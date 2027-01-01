import { useSyncExternalStore } from 'react'
import { addCost, changePerson, panelOf, setPicture } from '../comic/edit.ts'
import type { Comic, Panel } from '../comic/types.ts'
import { bounds } from '../comic/geometry.ts'
import { panelQuads } from '../comic/grid.ts'
import { changeComic, getApp } from '../store/app.ts'
import { keepPicture, pictureBlob } from '../store/pictures.ts'
import { changePrompt, panelPrompt, personPrompt } from './prompts.ts'
import { Trouble, type Studio } from './types.ts'

export type Job = { comic: string; kind: 'panel' | 'person'; id: string; /** Only this is to become different in the picture. */ wish?: string; state: 'waiting' | 'drawing' | 'failed'; trouble?: string }

/** `done` of `total` pictures of the present run have come to an end, good or bad. */
type Queue = { jobs: Job[]; done: number; total: number }
let queue: Queue = { jobs: [], done: 0, total: 0 }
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

const drawOne = async (job: Job, studio: Studio): Promise<void> => {
  const { comic } = getApp()
  if (comic.id !== job.comic) throw new Trouble('other', 'Another comic is open.')
  if (job.kind === 'person') {
    const person = comic.people.find((p) => p.id === job.id)
    if (!person) return
    const picture = await keepPicture(await studio.draw({ prompt: personPrompt(comic, person), references: [], shape: 2 / 3 }))
    await changeComic(job.comic, (c) => addCost(studio.prices.picture)(changePerson(job.id, { picture })(c)))
    return
  }
  const panel = panelOf(comic, job.id)
  if (!panel) return
  const { prompt, references } = job.wish && panel.picture ? changePrompt(comic, panel, job.wish) : panelPrompt(comic, panel)
  const blobs = await Promise.all(references.map((r) => pictureBlob(r.id)))
  const blob = await studio.draw({ prompt, references: blobs, shape: shapeOf(comic, job.id) })
  const people = panel.people.flatMap((id) => comic.people.find((p) => p.id === id) ?? [])
  // Without the heads the tails point where the script put the people. That is no reason to lose a picture.
  const figures = people.length === 0 ? [] : await studio.find(blob, people).catch(() => [])
  const picture = await keepPicture(blob, figures)
  const cost = studio.prices.picture + references.length * studio.prices.reference + (people.length > 0 ? studio.prices.look : 0)
  await changeComic(job.comic, (c) => addCost(cost)(setPicture(job.id, picture)(c)))
}

/** Set by Stop: what is already ordered still arrives, nothing more is asked for. */
let halted = false
const sleep = (s: number): Promise<void> => new Promise((ok) => setTimeout(ok, s * 1000))
const end = (job: Job, trouble?: string): void => {
  set({ done: queue.done + 1 })
  if (trouble === undefined) drop(job)
  else update(job, { state: 'failed', trouble })
}

const worker = async (studio: Studio): Promise<void> => {
  for (;;) {
    const waiting = queue.jobs.filter((j) => j.state === 'waiting')
    // People come first: every panel needs their pictures.
    const job = waiting.find((j) => j.kind === 'person') ?? waiting[0]
    if (!job) return
    if (job.kind === 'panel' && queue.jobs.some((j) => j.kind === 'person' && j.state === 'drawing')) {
      await sleep(0.3)
      continue
    }
    update(job, { state: 'drawing' })
    for (let attempt = 1; ; attempt++) {
      try {
        await drawOne(job, studio)
        end(job)
        break
      } catch (e) {
        const trouble = e instanceof Trouble ? e : new Trouble('other', e instanceof Error ? e.message : 'The picture did not arrive.')
        if (trouble.kind === 'busy' && attempt < 5) {
          await sleep(trouble.wait ?? 6 * attempt)
          if (!halted) continue
          end(job)
          break
        }
        end(job, trouble.message)
        // A bad key or an empty account fails for every picture. Ask once, not twenty times.
        if (trouble.kind === 'key' || trouble.kind === 'credit' || trouble.kind === 'offline') {
          for (const j of queue.jobs.filter((k) => k.state === 'waiting')) end(j, trouble.message)
          return
        }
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
  const added = fresh.filter((f) => !busy.some((j) => j.id === f.id))
  set({ jobs: [...busy, ...added], ...(busy.length === 0 ? { done: 0, total: added.length } : { total: queue.total + added.length }) })
  halted = false
  while (running < AT_ONCE) {
    running++
    void worker(studio).finally(() => {
      running--
    })
  }
}

/** Nothing new is asked for. What is already ordered is paid for, so it may still arrive. */
export const stopDrawing = (): void => {
  halted = true
  const left = queue.jobs.filter((j) => j.state !== 'waiting')
  set({ jobs: left, total: queue.total - (queue.jobs.length - left.length) })
}
export const isHalted = (): boolean => halted
export const forgetTrouble = (): void => set({ jobs: queue.jobs.filter((j) => j.state !== 'failed') })

if (typeof window !== 'undefined') {
  // The browser asks before the page is left while pictures are on their way.
  addEventListener('beforeunload', (e) => {
    if (queue.jobs.some((j) => j.state !== 'failed')) e.preventDefault()
  })
}
