import { LAYOUTS, MOST_PANELS, plainLayout } from './grid.ts'
import { newId, type Comic, type Grid, type GridPart, type Page, type Panel, type Person, type Picture, type Spot, type Words, type WordsKind } from './types.ts'

/**
 * Every change to a comic is a function from the old one to the new one. What does not change is
 * the same object as before, so nothing else on the page can move.
 */
export type Change = (c: Comic) => Comic

const onPanel = (id: string, f: (p: Panel) => Panel): Change => (c) => ({
  ...c,
  pages: c.pages.map((page) => (page.panels.some((p) => p.id === id) ? { ...page, panels: page.panels.map((p) => (p.id === id ? f(p) : p)) } : page)),
})

const onPage = (id: string, f: (p: Page) => Page): Change => (c) => ({ ...c, pages: c.pages.map((p) => (p.id === id ? f(p) : p)) })

export const pageOf = (c: Comic, panelId: string): Page | undefined => c.pages.find((p) => p.panels.some((q) => q.id === panelId))
export const panelOf = (c: Comic, id: string): Panel | undefined => c.pages.flatMap((p) => p.panels).find((p) => p.id === id)
export const panelOfWords = (c: Comic, id: string): Panel | undefined => c.pages.flatMap((p) => p.panels).find((p) => p.words.some((w) => w.id === id))

/** Balloons that no person has placed find a new place. */
const loosen = (p: Panel): Panel => ({
  ...p,
  words: p.words.map((w) => {
    if (w.hand || !w.at) return w
    const { at: _at, lines: _lines, ...rest } = w
    return rest
  }),
})

/** Where the balloons of a panel stand now. Written down before the first change, so that the others stay. */
export type Pins = Map<string, { at: Spot; lines: number }>
const pinned = (p: Panel, pins: Pins): Panel => ({ ...p, words: p.words.map((w) => (w.at ? w : { ...w, ...pins.get(w.id) })) })
/** Other words or another size need other lines. */
const reflow = ({ lines: _lines, ...w }: Words): Words => w

export const changeWords = (panelId: string, id: string, patch: Partial<Words>, pins: Pins): Change => {
  const change = onPanel(panelId, (p) => {
    const q = pinned(p, pins)
    const same = patch.text === undefined && patch.size === undefined
    return { ...q, words: q.words.map((w) => (w.id === id ? { ...(same ? w : reflow(w)), ...patch } : w)) }
  })
  return (c) => {
    const next = change(c)
    const isTitle = panelOf(c, panelId)?.words.find((w) => w.id === id)?.kind === 'title'
    return isTitle && patch.text !== undefined ? { ...next, title: patch.text.replaceAll('*', '') } : next
  }
}

/** Another kind has another shape: a balloon that no person has placed looks for a new place among the others, which stay. */
export const changeKind = (panelId: string, id: string, kind: WordsKind, pins: Pins): Change =>
  onPanel(panelId, (p) => ({
    ...p,
    words: pinned(p, pins).words.map((w) => {
      if (w.id !== id) return w
      const { at, ...rest } = reflow(w)
      return { ...rest, kind, ...(w.hand && at ? { at } : {}) }
    }),
  }))

/** The tail goes back to the speaker's mouth. */
export const freeTail = (panelId: string, id: string): Change =>
  onPanel(panelId, (p) => ({
    ...p,
    words: p.words.map((w) => {
      if (w.id !== id) return w
      const { tip: _tip, ...rest } = w
      return rest
    }),
  }))

export const addWords = (panelId: string, kind: WordsKind, text: string, pins: Pins, id = newId()): Change =>
  onPanel(panelId, (p) => {
    const last = p.words.findLast((w) => w.who)?.who
    const other = p.people.find((who) => who !== last) ?? p.people[0]
    const speaks = kind !== 'caption' && kind !== 'sound'
    return { ...pinned(p, pins), words: [...pinned(p, pins).words, { id, kind, text, ...(speaks && other ? { who: other } : {}) }] }
  })

export const removeWords = (panelId: string, id: string, pins: Pins): Change =>
  onPanel(panelId, (p) => ({ ...pinned(p, pins), words: pinned(p, pins).words.filter((w) => w.id !== id) }))

export const tidyWords = (panelId: string): Change =>
  onPanel(panelId, (p) => ({ ...p, words: p.words.map(({ at: _at, tip: _tip, hand: _hand, lines: _lines, ...rest }) => rest) }))

export const changePanel = (id: string, patch: Partial<Pick<Panel, 'scene' | 'shot' | 'people' | 'view' | 'frame'>>): Change => onPanel(id, (p) => ({ ...p, ...patch }))

const withoutPicture = ({ picture: _p, front: _f, view: _v, ...rest }: Panel): Panel => rest

export const setPicture = (id: string, picture: Picture): Change =>
  onPanel(id, (p) => loosen({ ...withoutPicture(p), picture, earlier: [...(p.picture ? [p.picture] : []), ...(p.earlier ?? [])].filter((q) => q.id !== picture.id).slice(0, 8) }))

export const removePicture = (id: string): Change =>
  onPanel(id, (p) => (p.picture ? loosen({ ...withoutPicture(p), earlier: [p.picture, ...(p.earlier ?? [])].slice(0, 8) }) : p))

/** Two panels change places, each with its picture and its words. They may be on different pages. */
export const swapPanels = (a: string, b: string): Change => (c) => {
  const [pa, pb] = [panelOf(c, a), panelOf(c, b)]
  if (!pa || !pb || a === b) return c
  // How a panel sits on the paper belongs to the place, not to the picture.
  const into = (p: Panel, place: Panel): Panel => {
    const { frame: _frame, ...rest } = loosen(p)
    return place.frame ? { ...rest, frame: place.frame } : rest
  }
  return {
    ...c,
    pages: c.pages.map((page) =>
      page.panels.some((p) => p.id === a || p.id === b)
        ? { ...page, panels: page.panels.map((p) => (p.id === a ? into(pb, pa) : p.id === b ? into(pa, pb) : p)) }
        : page,
    ),
  }
}

export const setGrid = (pageId: string, grid: Grid): Change => onPage(pageId, (p) => ({ ...p, grid, panels: p.panels.map(loosen) }))

const emptyPanel = (people: string[] = []): Panel => ({ id: newId(), scene: '', shot: 'middle', people, words: [] })

/** Goes to the n-th leaf of the grid and puts something else there. `null` takes the leaf out. */
const replaceLeaf = (grid: Grid, n: number, by: Grid | null): { grid: Grid | null; left: number } => {
  if (grid === 'panel') return n === 0 ? { grid: by, left: -1 } : { grid, left: n - 1 }
  const down = 'rows' in grid
  let left = n
  const parts: GridPart[] = []
  for (const [share, inner] of down ? grid.rows : grid.cols) {
    if (left < 0) {
      parts.push([share, inner])
      continue
    }
    const r = replaceLeaf(inner, left, by)
    left = r.left
    if (r.grid) parts.push([share, r.grid])
  }
  if (parts.length === 0) return { grid: null, left }
  if (parts.length === 1) return { grid: parts[0]![1], left }
  const tilt = grid.tilt === undefined ? {} : { tilt: grid.tilt }
  return { grid: down ? { rows: parts, ...tilt } : { cols: parts, ...tilt }, left }
}

/** Cuts one panel in two. The others keep their place. */
export const splitPanel = (id: string, side: 'beside' | 'below'): Change => (c) => {
  const page = pageOf(c, id)
  if (!page || page.panels.length >= MOST_PANELS) return c
  const n = page.panels.findIndex((p) => p.id === id)
  const two: GridPart[] = [
    [1, 'panel'],
    [1, 'panel'],
  ]
  const grid = replaceLeaf(page.grid, n, side === 'beside' ? { cols: two } : { rows: two }).grid ?? 'panel'
  const old = loosen(page.panels[n]!)
  const { frame: _frame, ...plain } = old
  return onPage(page.id, (p) => ({ ...p, grid, panels: [...p.panels.slice(0, n), p.panels.length === 1 ? plain : old, emptyPanel(old.people), ...p.panels.slice(n + 1)] }))(c)
}

export const removePanel = (id: string): Change => (c) => {
  const page = pageOf(c, id)
  if (!page) return c
  if (page.panels.length === 1) return removePage(page.id)(c)
  const n = page.panels.findIndex((p) => p.id === id)
  const grid = replaceLeaf(page.grid, n, null).grid ?? 'panel'
  return onPage(page.id, (p) => ({ ...p, grid, panels: p.panels.filter((q) => q.id !== id).map(loosen) }))(c)
}

export const addPage = (after: string): Change => (c) => {
  const at = c.pages.findIndex((p) => p.id === after) + 1
  const page: Page = { id: newId(), grid: LAYOUTS[4]![0]!, panels: [emptyPanel(), emptyPanel(), emptyPanel(), emptyPanel()] }
  return { ...c, pages: [...c.pages.slice(0, at), page, ...c.pages.slice(at)] }
}

export const removePage = (id: string): Change => (c) => (c.pages.length === 1 ? c : { ...c, pages: c.pages.filter((p) => p.id !== id) })

export const movePage = (id: string, by: number): Change => (c) => {
  const from = c.pages.findIndex((p) => p.id === id)
  const to = Math.min(c.pages.length - 1, Math.max(0, from + by))
  const pages = [...c.pages]
  const [page] = pages.splice(from, 1)
  pages.splice(to, 0, page!)
  return { ...c, pages }
}

export const addCost = (dollars: number): Change => (c) => ({ ...c, spent: (c.spent ?? 0) + dollars })

export const changePerson = (id: string, patch: Partial<Omit<Person, 'id'>>): Change => (c) => ({ ...c, people: c.people.map((p) => (p.id === id ? { ...p, ...patch } : p)) })

export const addPerson = (person: Person): Change => (c) => ({ ...c, people: [...c.people, person] })

export const removePerson = (id: string): Change => (c) => ({
  ...c,
  people: c.people.filter((p) => p.id !== id),
  pages: c.pages.map((page) => ({
    ...page,
    panels: page.panels.map((p) =>
      p.people.includes(id) || p.words.some((w) => w.who === id)
        ? {
            ...p,
            people: p.people.filter((q) => q !== id),
            words: p.words.map((w) => {
              if (w.who !== id) return w
              const { who: _who, ...rest } = w
              return rest
            }),
          }
        : p,
    ),
  })),
})

/**
 * Moves the line between two neighbours of a split. `path` leads to the split, `index` is the part before the line.
 * The balloons keep their places in their panels.
 */
export const moveGutter = (pageId: string, path: number[], index: number, by: number, pins: Pins): Change =>
  onPage(pageId, (page) => {
    const go = (grid: Grid, rest: number[]): Grid => {
      if (grid === 'panel') return grid
      const down = 'rows' in grid
      const parts = down ? grid.rows : grid.cols
      const tilt = grid.tilt === undefined ? {} : { tilt: grid.tilt }
      const wrap = (p: GridPart[]): Grid => (down ? { rows: p, ...tilt } : { cols: p, ...tilt })
      if (rest.length > 0) return wrap(parts.map(([s, g], i): GridPart => [s, i === rest[0] ? go(g, rest.slice(1)) : g]))
      const total = parts.reduce((sum, [s]) => sum + s, 0)
      const [a, b] = [parts[index]![0], parts[index + 1]![0]]
      const least = total * 0.12
      const shift = Math.max(Math.min(0, least - a), Math.min(Math.max(0, b - least), by * total))
      return wrap(parts.map(([s, g], i): GridPart => [i === index ? s + shift : i === index + 1 ? s - shift : s, g]))
    }
    return { ...page, grid: go(page.grid, path), panels: page.panels.map((p) => pinned(p, pins)) }
  })

export const fixPage = (page: Page, count: (g: Grid) => number): Page => (count(page.grid) === page.panels.length ? page : { ...page, grid: plainLayout(page.panels.length) })
