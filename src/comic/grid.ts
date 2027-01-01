import { bounds, mixPt, pt, type Box, type Pt, type Quad } from './geometry.ts'
import type { Grid, GridPart } from './types.ts'

/** The page in units. 2:3 sits between a folded A4 sheet and a folded Letter sheet. */
export const PAGE = { w: 1000, h: 1500 } as const
export const MARGIN = 50
/** Rows stand further apart than columns, so that the eye goes across before it goes down. */
const GAP_ROWS = 22
const GAP_COLS = 14

const CONTENT: Box = { x: MARGIN, y: MARGIN, w: PAGE.w - 2 * MARGIN, h: PAGE.h - 2 * MARGIN }

const quadOf = (b: Box): Quad => [pt(b.x, b.y), pt(b.x + b.w, b.y), pt(b.x + b.w, b.y + b.h), pt(b.x, b.y + b.h)]

/** Cuts a four-cornered area into parts. `tilt` leans the cuts, as a share of the length of the area. */
const cut = (q: Quad, parts: GridPart[], down: boolean, tilt: number): Quad[] => {
  const [tl, tr, br, bl] = q
  const gap = down ? GAP_ROWS : GAP_COLS
  // The two edges that the cuts run between: left and right for rows, top and bottom for columns.
  const [a0, a1, b0, b1] = down ? [tl, bl, tr, br] : [tl, tr, bl, br]
  const length = Math.hypot(a1.x - a0.x, a1.y - a0.y)
  const half = gap / 2 / length
  const total = parts.reduce((sum, [share]) => sum + share, 0)
  let at = 0
  return parts.map(([share], i) => {
    const from = at / total
    at += share
    const to = at / total
    const lean = (k: number): number => (k % 2 === 0 ? tilt : -tilt)
    const start = i === 0 ? [0, 0] : [from - lean(i) + half, from + lean(i) + half]
    const end = i === parts.length - 1 ? [1, 1] : [to - lean(i + 1) - half, to + lean(i + 1) - half]
    const p = (e0: Pt, e1: Pt, t: number): Pt => mixPt(e0, e1, t)
    const [as, ae, bs, be] = [p(a0, a1, start[0]!), p(a0, a1, end[0]!), p(b0, b1, start[1]!), p(b0, b1, end[1]!)]
    return down ? [as, bs, be, ae] : [as, ae, be, bs]
  })
}

const walk = (grid: Grid, q: Quad): Quad[] => {
  if (grid === 'panel') return [q]
  const down = 'rows' in grid
  const parts = down ? grid.rows : grid.cols
  const quads = cut(q, parts, down, grid.tilt ?? 0)
  return parts.flatMap(([, inner], i) => walk(inner, quads[i]!))
}

/** The corners of each panel, in reading order. */
export const panelQuads = (grid: Grid): Quad[] => walk(grid, quadOf(CONTENT))

/** Moves every side that lies on the content border out to the edge of the paper. */
export const toPaperEdge = (q: Quad): Quad => {
  const out = (p: Pt): Pt => {
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 1
    return pt(
      near(p.x, CONTENT.x) ? 0 : near(p.x, CONTENT.x + CONTENT.w) ? PAGE.w : p.x,
      near(p.y, CONTENT.y) ? 0 : near(p.y, CONTENT.y + CONTENT.h) ? PAGE.h : p.y,
    )
  }
  return [out(q[0]), out(q[1]), out(q[2]), out(q[3])]
}

export const countPanels = (grid: Grid): number =>
  grid === 'panel' ? 1 : ('rows' in grid ? grid.rows : grid.cols).reduce((n, [, g]) => n + countPanels(g), 0)

const P = 'panel' as const
const row = (...shares: number[]): Grid => (shares.length === 1 ? P : { cols: shares.map((s): GridPart => [s, P]) })
const rows = (...parts: [number, Grid][]): Grid => ({ rows: parts })

/** Ready-made pages by number of panels. The first of each list is the plainest. */
export const LAYOUTS: Record<number, Grid[]> = {
  1: [P],
  2: [rows([1, P], [1, P]), rows([2.2, P], [1, P]), rows([1, P], [2.2, P]), { rows: [[1, P], [1, P]], tilt: 0.05 }],
  3: [
    rows([1, P], [1, P], [1, P]),
    rows([1.5, P], [1, row(1, 1)]),
    rows([1, row(1, 1)], [1.5, P]),
    { cols: [[1, P], [1.7, rows([1, P], [1, P])]] },
    rows([0.7, P], [1.9, P], [0.7, P]),
    { rows: [[1, P], [1, P], [1, P]], tilt: 0.04 },
  ],
  4: [
    rows([1, P], [1, row(1, 1)], [1, P]),
    rows([1, row(1, 1)], [1, row(1, 1)]),
    rows([1.3, P], [1, row(1, 1, 1)]),
    rows([1, row(2, 3)], [1, row(3, 2)]),
    { cols: [[1, P], [1.8, rows([1, P], [1, P], [1, P])]] },
    rows([1, row(1, 1, 1)], [1.9, P]),
    { rows: [[1, P], [0.8, { cols: [[1, P], [1, P]], tilt: 0.06 }], [1, P]], tilt: 0.03 },
  ],
  5: [
    rows([1, P], [1, row(1, 1)], [1, row(1, 1)]),
    rows([1, row(1, 1)], [1, P], [1, row(1, 1)]),
    rows([1.1, P], [0.9, row(1, 2)], [1, row(3, 2)]),
    rows([1, row(1, 1, 1)], [1.4, P], [0.8, P]),
    rows([1, row(3, 2)], [1, row(1, 2)], [0.9, P]),
    { rows: [[0.85, P], [1, { cols: [[1.2, P], [1, P]], tilt: 0.05 }], [0.7, P], [0.7, P]], tilt: 0.02 },
  ],
  6: [
    rows([1, row(1, 1)], [1, row(1, 1)], [1, row(1, 1)]),
    rows([1, P], [1, row(1, 1)], [1.1, row(1, 1, 1)]),
    rows([1, row(1, 1, 1)], [1.2, P], [1, row(1, 1)]),
    rows([1, row(2, 3)], [1, row(3, 2)], [1, row(2, 3)]),
  ],
  7: [
    rows([1, row(1, 1)], [1, row(1, 1, 1)], [1, row(1, 1)]),
    rows([1, P], [0.9, row(1, 1, 1)], [0.9, row(1, 1, 1)]),
  ],
  8: [
    rows([1, row(1, 1)], [1, row(1, 1, 1)], [1, row(1, 1, 1)]),
    rows([1, row(1, 1)], [1, row(1, 1)], [1, row(1, 1)], [1, row(1, 1)]),
  ],
  9: [rows([1, row(1, 1, 1)], [1, row(1, 1, 1)], [1, row(1, 1, 1)])],
}
export const MOST_PANELS = 9

export const plainLayout = (n: number): Grid => LAYOUTS[Math.min(MOST_PANELS, Math.max(1, n))]![0]!

export const quadBox = (q: Quad): Box => bounds(q)

/** The line between two parts of a split, for dragging it. */
export type Gutter = { path: number[]; index: number; down: boolean; from: Pt; to: Pt; length: number }

export const gutters = (grid: Grid): Gutter[] => {
  const go = (g: Grid, q: Quad, path: number[]): Gutter[] => {
    if (g === 'panel') return []
    const down = 'rows' in g
    const parts = down ? g.rows : g.cols
    const quads = cut(q, parts, down, g.tilt ?? 0)
    const length = down ? Math.hypot(q[3].x - q[0].x, q[3].y - q[0].y) : Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y)
    const lines = quads.slice(0, -1).map((a, index): Gutter => {
      const b = quads[index + 1]!
      return down
        ? { path, index, down, length, from: mixPt(a[3], b[0], 0.5), to: mixPt(a[2], b[1], 0.5) }
        : { path, index, down, length, from: mixPt(a[1], b[0], 0.5), to: mixPt(a[2], b[3], 0.5) }
    })
    return [...lines, ...parts.flatMap(([, inner], i) => go(inner, quads[i]!, [...path, i]))]
  }
  return go(grid, quadOf(CONTENT), [])
}

export type Size = 'small' | 'normal' | 'big'

/**
 * Makes a page from how much each panel matters: a big one gets a row of its own, the others share rows.
 * `turn` changes from page to page, so that two pages with the same sizes do not look the same.
 */
export const gridFor = (sizes: Size[], turn: number, lively: boolean): Grid => {
  if (sizes.length === 1) return P
  const wide: Record<Size, number> = { small: 1 / 3, normal: 1 / 2, big: 1 }
  const lines: Size[][] = []
  let room = 0
  for (const s of sizes) {
    if (wide[s] > room + 0.01) {
      lines.push([])
      room = 1
    }
    lines[lines.length - 1]!.push(s)
    room -= wide[s]
  }
  const rowsOf = lines.map((line, i): GridPart => {
    const tall = line.includes('big') ? 1.45 : line.includes('normal') ? 1 : 0.8
    if (line.length === 1) return [tall, P]
    const lean = (i + turn) % 2 === 0
    const shares = line.map((s, k) => wide[s] * (line.length === 2 && k === (lean ? 0 : 1) ? 1.35 : 1))
    return [tall, { cols: shares.map((s): GridPart => [s, P]), ...(lively ? { tilt: lean ? 0.05 : -0.05 } : {}) }]
  })
  if (rowsOf.length === 1) return rowsOf[0]![1]
  return { rows: rowsOf, ...(lively ? { tilt: 0.015 } : {}) }
}
