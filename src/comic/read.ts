import { countPanels, plainLayout } from './grid.ts'
import { newId, type Comic, type Figure, type Grid, type GridPart, type Page, type Panel, type Person, type Picture, type Spot, type Words, type WordsKind } from './types.ts'

/** Reads a comic that comes from outside (a file, the browser's database). Throws when it is not one. */

type Bag = { [key: string]: unknown }
const isBag = (v: unknown): v is Bag => typeof v === 'object' && v !== null && !Array.isArray(v)
const bag = (v: unknown): Bag => {
  if (!isBag(v)) throw new Error('This is not a StripSmith comic.')
  return v
}
const str = (v: unknown, or = ''): string => (typeof v === 'string' ? v : or)
const num = (v: unknown, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : or)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const oneOf = <T extends string>(v: unknown, all: readonly T[], or: T): T => all.find((a) => a === v) ?? or
const maybe = <K extends string, T>(key: K, value: T | undefined): { [k in K]?: T } => (value === undefined ? {} : ({ [key]: value } as { [k in K]?: T }))

const KINDS: readonly WordsKind[] = ['speech', 'thought', 'shout', 'whisper', 'caption', 'sound', 'title']

const spot = (v: unknown): Spot | undefined => (isBag(v) ? { x: num(v['x'], 0.5), y: num(v['y'], 0.5) } : undefined)
const picture = (v: unknown): Picture | undefined => {
  if (!isBag(v) || typeof v['id'] !== 'string') return undefined
  return {
    id: v['id'],
    width: num(v['width'], 1),
    height: num(v['height'], 1),
    figures: list(v['figures']).map(bag).map((f): Figure => ({ who: str(f['who']), mouth: spot(f['mouth']) ?? { x: 0.5, y: 0.5 }, head: num(f['head'], 0.1) })),
    ...maybe('own', v['own'] === true ? true : undefined),
  }
}

const words = (v: unknown): Words => {
  const w = bag(v)
  return {
    id: str(w['id']) || newId(),
    kind: oneOf(w['kind'], KINDS, 'speech'),
    text: str(w['text']),
    ...maybe('who', typeof w['who'] === 'string' ? w['who'] : undefined),
    ...maybe('at', spot(w['at'])),
    ...maybe('tip', spot(w['tip'])),
    ...maybe('hand', w['hand'] === true ? true : undefined),
    ...maybe('lines', typeof w['lines'] === 'number' ? w['lines'] : undefined),
    ...maybe('size', typeof w['size'] === 'number' ? w['size'] : undefined),
    ...maybe('turn', typeof w['turn'] === 'number' ? w['turn'] : undefined),
    ...maybe('colour', typeof w['colour'] === 'string' && /^#[0-9a-f]{6}$/i.test(w['colour']) ? w['colour'] : undefined),
  }
}

const panel = (v: unknown): Panel => {
  const p = bag(v)
  const view = isBag(p['view']) ? { x: num(p['view']['x'], 0.5), y: num(p['view']['y'], 0.5), zoom: num(p['view']['zoom'], 1) } : undefined
  const earlier = list(p['earlier']).flatMap((e) => picture(e) ?? [])
  return {
    id: str(p['id']) || newId(),
    scene: str(p['scene']),
    shot: oneOf(p['shot'], ['wide', 'middle', 'close'], 'middle'),
    people: list(p['people']).filter((w) => typeof w === 'string'),
    words: list(p['words']).map(words),
    ...maybe('picture', picture(p['picture'])),
    ...(earlier.length > 0 ? { earlier } : {}),
    ...maybe('view', view),
    ...maybe('front', picture(p['front'])),
    ...(p['frame'] === undefined ? {} : { frame: oneOf(p['frame'], ['line', 'none', 'bleed'], 'line') }),
  }
}

const grid = (v: unknown): Grid => {
  if (!isBag(v)) return 'panel'
  const parts = (w: unknown): GridPart[] => list(w).map((p): GridPart => [Math.max(0.01, num(list(p)[0], 1)), grid(list(p)[1])])
  const tilt = typeof v['tilt'] === 'number' ? { tilt: v['tilt'] } : {}
  if (Array.isArray(v['rows']) && v['rows'].length > 0) return { rows: parts(v['rows']), ...tilt }
  if (Array.isArray(v['cols']) && v['cols'].length > 0) return { cols: parts(v['cols']), ...tilt }
  return 'panel'
}

const page = (v: unknown): Page => {
  const p = bag(v)
  const panels = list(p['panels']).map(panel)
  if (panels.length === 0) throw new Error('This comic has an empty page.')
  const g = grid(p['grid'])
  return { id: str(p['id']) || newId(), panels, grid: countPanels(g) === panels.length ? g : plainLayout(panels.length) }
}

export const readComic = (v: unknown): Comic => {
  const c = bag(v)
  const pages = list(c['pages']).map(page)
  if (pages.length === 0) throw new Error('This is not a StripSmith comic.')
  return {
    id: str(c['id']) || newId(),
    title: str(c['title'], 'Untitled'),
    by: str(c['by']),
    story: str(c['story']),
    look: str(c['look'], 'glow'),
    capitals: c['capitals'] !== false,
    cover: c['cover'] === true,
    ...maybe('spent', typeof c['spent'] === 'number' ? c['spent'] : undefined),
    changed: num(c['changed'], 0),
    people: list(c['people']).map(bag).map((p): Person => ({ id: str(p['id']) || newId(), name: str(p['name']), looks: str(p['looks']), ...maybe('picture', picture(p['picture'])) })),
    pages,
  }
}

/** Every picture a comic needs, also the earlier ones. */
export const picturesOf = (c: Comic): Picture[] => [
  ...c.people.flatMap((p) => p.picture ?? []),
  ...c.pages.flatMap((p) => p.panels.flatMap((q) => [...(q.picture ? [q.picture] : []), ...(q.front ? [q.front] : []), ...(q.earlier ?? [])])),
]
