import { useSyncExternalStore } from 'react'
import { changePerson, panelOf, setPicture } from '../comic/edit.ts'
import type { Comic, Panel } from '../comic/types.ts'
import { bounds } from '../comic/geometry.ts'
import { panelQuads } from '../comic/grid.ts'
import { changeComic, getApp } from '../store/app.ts'
import { keepPicture, pictureBlob } from '../store/pictures.ts'
import { changePrompt, panelPrompt, personPrompt } from './prompts.ts'
import { Trouble, type Studio } from './types.ts'

export type Job = { comic: string; kind: 'panel' | 'person'; id: string; /** Only this is to become different in the picture. */ wish?: string; state: 'waiting' | 'drawing' | 'failed'; trouble?: string }

type Queue = { jobs: Job[]; /** Dollars, since the page was opened. */ spent: number }
let queue: Queue = { jobs: [], spent: 0 }
const listeners = new Set<() => void>()
const set = (q: Partial<Queue>): void => {
  queue = { ...queue, ...q }
  for (const f of listeners) f()
}
export const useQueue = (): Queue =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => queue,
  )

/** How many pictures are asked for at the same time. New accounts may only ask for a few a minute. */
const AT_ONCE = 3

export const panelPrice = (studio: Studio, comic: Comic, panel: Panel): number =>
  studio.prices.picture + panelPrompt(comic, panel).references.length * studio.prices.reference + (panel.people.length > 0 ? studio.prices.look : 0)

const shapeOf = (comic: Comic, id: string): number => {
  for (const page of comic.pages) {
    const i = page.panels.findIndex((p) => p.id === id)
    if (i < 0) continue
    const b = bounds(panelQuads(page.grid)[i]!)
    return b.w / b.h
  }
  return 1
}

const update = (job: Job, patch: Partial<Job>): void => set({ jobs: queue.jobs.map((j) => (j.id === job.id && j.comic === job.comic ? { ...j, ...patch } : j)) })
const drop = (job: Job): void => set({ jobs: queue.jobs.filter((j) => !(j.id === job.id && j.comic === job.comic)) })

const drawOne = async (job: Job, studio: Studio, signal: AbortSignal): Promise<void> => {
  const { comic } = getApp()
  if (comic.id !== job.comic) throw new Trouble('other', 'Another comic is open.')
  if (job.kind === 'person') {
    const person = comic.people.find((p) => p.id === job.id)
    if (!person) return
    const blob = await studio.draw({ prompt: personPrompt(comic, person), references: [], shape: 2 / 3 }, signal)
    set({ spent: queue.spent + studio.prices.picture })
    const picture = await keepPicture(blob)
    await changeComic(job.comic, changePerson(job.id, { picture }))
    return
  }
  const panel = panelOf(comic, job.id)
  if (!panel) return
  const { prompt, references } = job.wish && panel.picture ? changePrompt(comic, panel, job.wish) : panelPrompt(comic, panel)
  const blobs = await Promise.all(references.map((r) => pictureBlob(r.id)))
  const blob = await studio.draw({ prompt, references: blobs, shape: shapeOf(comic, job.id) }, signal)
  set({ spent: queue.spent + studio.prices.picture + references.length * studio.prices.reference })
  const people = panel.people.flatMap((id) => comic.people.find((p) => p.id === id) ?? [])
  // Without the mouths the tails point where the script put the people. That is no reason to lose a picture.
  const figures = people.length === 0 ? [] : await studio.find(blob, people, signal).catch(() => [])
  if (people.length > 0) set({ spent: queue.spent + studio.prices.look })
  const picture = await keepPicture(blob, figures)
  await changeComic(job.comic, setPicture(job.id, picture))
}

let abort: AbortController | null = null
const sleep = (s: number, signal: AbortSignal): Promise<void> =>
  new Promise((ok, no) => {
    const t = setTimeout(ok, s * 1000)
    signal.addEventListener('abort', () => (clearTimeout(t), no(new DOMException('Stopped', 'AbortError'))), { once: true })
  })

const worker = async (studio: Studio, signal: AbortSignal): Promise<void> => {
  for (;;) {
    const waiting = queue.jobs.filter((j) => j.state === 'waiting')
    // People come first: every panel needs their pictures.
    const job = waiting.find((j) => j.kind === 'person') ?? waiting[0]
    if (!job || signal.aborted) return
    if (job.kind === 'panel' && queue.jobs.some((j) => j.kind === 'person' && j.state === 'drawing')) {
      await sleep(0.3, signal).catch(() => undefined)
      continue
    }
    update(job, { state: 'drawing' })
    for (let attempt = 1; ; attempt++) {
      try {
        await drawOne(job, studio, signal)
        drop(job)
        break
      } catch (e) {
        if (signal.aborted) return
        const trouble = e instanceof Trouble ? e : new Trouble('other', e instanceof Error ? e.message : 'The picture did not arrive.')
        if (trouble.kind === 'busy' && attempt < 5) {
          await sleep(trouble.wait ?? 6 * attempt, signal).catch(() => undefined)
          if (signal.aborted) return
          continue
        }
        // A bad key or an empty account fails for every picture. Ask once, not twenty times.
        const all = trouble.kind === 'key' || trouble.kind === 'credit' || trouble.kind === 'offline'
        set({ jobs: queue.jobs.map((j) => (j === queue.jobs.find((k) => k.id === job.id) || (all && j.state === 'waiting') ? { ...j, state: 'failed', trouble: trouble.message } : j)) })
        if (all) return
        break
      }
    }
  }
}

let running = 0
export const order = (studio: Studio, wanted: Pick<Job, 'kind' | 'id' | 'wish'>[]): void => {
  const comic = getApp().comic.id
  const fresh = wanted.map(({ kind, id, wish }): Job => ({ kind, id, ...(wish ? { wish } : {}), comic, state: 'waiting' }))
  const busy = queue.jobs.filter((j) => j.state !== 'failed')
  set({ jobs: [...busy, ...fresh.filter((f) => !busy.some((j) => j.id === f.id))] })
  if (!abort || abort.signal.aborted) abort = new AbortController()
  const { signal } = abort
  while (running < AT_ONCE) {
    running++
    void worker(studio, signal).finally(() => {
      running--
    })
  }
}

/** Nothing new is asked for. What the company already works on is given up, and may still cost. */
export const stopDrawing = (): void => {
  abort?.abort()
  abort = null
  set({ jobs: [] })
}
export const forgetTrouble = (): void => set({ jobs: queue.jobs.filter((j) => j.state !== 'failed') })
