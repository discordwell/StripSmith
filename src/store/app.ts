import { useSyncExternalStore } from 'react'
import story from '../../sample/moon-overboard.txt?raw'
import { moonOverboard } from '../../sample/moon-overboard.ts'
import type { Change } from '../comic/edit.ts'
import { picturesOf, readComic } from '../comic/read.ts'
import type { Comic } from '../comic/types.ts'
import { getAll, putOne, removeOne } from './db.ts'
import { forgetPictures, loadPictures } from './pictures.ts'

export type Place = 'read' | 'edit' | 'print' | 'new'
/** What the person is working on. Words and panels are on the open page. */
export type Chosen = { kind: 'nothing' } | { kind: 'panel'; id: string } | { kind: 'words'; id: string; panel: string } | { kind: 'people'; id?: string }

export type App = {
  comic: Comic
  past: Comic[]
  future: Comic[]
  place: Place
  page: number
  chosen: Chosen
  saving: 'saved' | 'saving' | 'failed'
  shelf: { id: string; title: string; changed: number }[]
  /** A short line at the foot of the screen. */
  note: { text: string; bad: boolean } | null
}

export const SAMPLE_ID = 'moon-overboard'
export const sample = (): Comic => moonOverboard(story)

let app: App = { comic: sample(), past: [], future: [], place: 'read', page: 0, chosen: { kind: 'nothing' }, saving: 'saved', shelf: [], note: null }
const listeners = new Set<() => void>()
const set = (patch: Partial<App>): void => {
  app = { ...app, ...patch }
  for (const f of listeners) f()
}
export const getApp = (): App => app
export const useApp = <T,>(pick: (a: App) => T): T =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => pick(app),
  )

const LAST = 'stripsmith.open'
const lastOpen = (id?: string): string | null => {
  try {
    if (id !== undefined) localStorage.setItem(LAST, id)
    return localStorage.getItem(LAST)
  } catch {
    return null
  }
}

// Saving: shortly after the last change, and at once when the page is left.
let timer: ReturnType<typeof setTimeout> | undefined
const save = async (): Promise<void> => {
  clearTimeout(timer)
  timer = undefined
  const { comic } = app
  try {
    await putOne('comics', comic)
    lastOpen(comic.id)
    const shelf = [{ id: comic.id, title: comic.title, changed: comic.changed }, ...app.shelf.filter((s) => s.id !== comic.id)]
    set({ shelf, ...(app.comic === comic ? { saving: 'saved' } : {}) })
  } catch {
    set({ saving: 'failed' })
  }
}
const saveSoon = (): void => {
  clearTimeout(timer)
  timer = setTimeout(() => void save(), 250)
  if (app.saving !== 'saving') set({ saving: 'saving' })
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && timer !== undefined) void save()
  })
  addEventListener('pagehide', () => {
    if (timer !== undefined) void save()
  })
}

let lastKey: string | undefined
/** Changes the open comic. Changes with the same `key` in a row are one step for undo. */
export const change = (f: Change, key?: string): void => {
  const next = f(app.comic)
  if (next === app.comic) return
  const join = key !== undefined && key === lastKey && app.past.length > 0
  lastKey = key
  set({ comic: { ...next, changed: Date.now() }, past: join ? app.past : [...app.past.slice(-99), app.comic], future: [] })
  saveSoon()
}

/** Changes a comic that may have been closed meanwhile: a picture that was paid for must not get lost. */
export const changeComic = async (id: string, f: Change): Promise<void> => {
  if (app.comic.id === id) {
    // It goes into every step of the history, so that no undo can take it away again.
    set({ comic: { ...f(app.comic), changed: Date.now() }, past: app.past.map(f), future: app.future.map(f) })
    await save()
    return
  }
  const stored = (await readAll()).find((c) => c.id === id)
  if (stored) await putOne('comics', { ...f(stored), changed: Date.now() })
}

const valid = (c: Comic): Partial<App> => ({ page: Math.min(app.page, c.pages.length - 1), chosen: { kind: 'nothing' } })
export const undo = (): void => {
  const before = app.past[app.past.length - 1]
  if (!before) return
  lastKey = undefined
  set({ comic: before, past: app.past.slice(0, -1), future: [app.comic, ...app.future], ...valid(before) })
  saveSoon()
}
export const redo = (): void => {
  const [next, ...rest] = app.future
  if (!next) return
  lastKey = undefined
  set({ comic: next, past: [...app.past, app.comic], future: rest, ...valid(next) })
  saveSoon()
}

export const go = (place: Place): void => set({ place, chosen: { kind: 'nothing' } })
export const turnTo = (page: number): void => {
  const to = Math.max(0, Math.min(app.comic.pages.length - 1, page))
  if (to !== app.page) set({ page: to, chosen: app.chosen.kind === 'people' ? app.chosen : { kind: 'nothing' } })
}
export const choose = (chosen: Chosen): void => set({ chosen })

let noteTimer: ReturnType<typeof setTimeout> | undefined
export const say = (text: string, bad = false): void => {
  clearTimeout(noteTimer)
  set({ note: { text, bad } })
  noteTimer = setTimeout(() => set({ note: null }), bad ? 9000 : 4000)
}

export const openComic = async (comic: Comic, place: Place = 'read'): Promise<void> => {
  if (timer !== undefined) await save()
  lastKey = undefined
  lastOpen(comic.id)
  set({ comic, past: [], future: [], page: 0, chosen: { kind: 'nothing' }, place })
  await loadPictures(picturesOf(comic).map((p) => p.id))
}

/** Takes a comic that is new on this device, keeps it, and opens it. */
export const addComic = async (comic: Comic, place: Place): Promise<void> => {
  await openComic(comic, place)
  await save()
}

const readAll = async (): Promise<Comic[]> =>
  (await getAll('comics')).flatMap((c) => {
    try {
      return [readComic(c)]
    } catch {
      return []
    }
  })

export const openFromShelf = async (id: string): Promise<void> => {
  const found = (await readAll()).find((c) => c.id === id)
  await openComic(found ?? sample())
}

export const removeComic = async (id: string): Promise<void> => {
  const all = await readAll()
  const gone = all.find((c) => c.id === id)
  await removeOne('comics', id)
  const kept = new Set(all.filter((c) => c.id !== id).flatMap((c) => picturesOf(c).map((p) => p.id)))
  if (gone) await forgetPictures(picturesOf(gone).map((p) => p.id).filter((p) => !kept.has(p)))
  set({ shelf: app.shelf.filter((s) => s.id !== id) })
  if (app.comic.id === id) {
    clearTimeout(timer)
    timer = undefined
    await openComic(sample())
  }
}

/** Opens what was open last time, else the sample. */
export const wake = async (): Promise<void> => {
  try {
    const all = (await readAll()).sort((a, b) => b.changed - a.changed)
    set({ shelf: all.map(({ id, title, changed }) => ({ id, title, changed })) })
    const last = all.find((c) => c.id === lastOpen())
    if (last) await openComic(last)
  } catch {
    say('This browser does not keep anything. Save a copy before you close the page.', true)
  }
}
