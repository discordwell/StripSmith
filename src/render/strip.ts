import { bounds, clamp, rect, type Box, type Quad } from '../comic/geometry.ts'
import { PAGE, panelQuads } from '../comic/grid.ts'
import { lookOf } from '../comic/looks.ts'
import type { Comic, Panel } from '../comic/types.ts'
import type { Faces } from '../lettering/font.ts'
import { crowding, place } from '../lettering/place.ts'
import { headsOf, paintPanel, pictureBox, type Drawn, type PanelPlace } from './page.ts'

const WIDTH = PAGE.w
const SIDE = 26
/** Lettering on a phone: 17 px on a screen 390 px wide. */
const STRIP_EM = 44
const GAP = 34
const PAGE_GAP = 70
/** Each piece paints a little of the next one, or a hair line would show between them. */
const OVERLAP = 3

const quadOf = (b: Box): Quad => [
  { x: b.x, y: b.y },
  { x: b.x + b.w, y: b.y },
  { x: b.x + b.w, y: b.y + b.h },
  { x: b.x, y: b.y + b.h },
]

/** The height of a panel in the strip: as on the page, but never a slit and never longer than a screen. */
const stripHeight = (panel: Panel, onPage: Box, width: number): number => {
  const shape = onPage.w / onPage.h
  const bleed = panel.frame === 'bleed'
  // A wide view without people may stay wide; with people it is brought nearer.
  return width / clamp(shape, bleed ? 0.66 : 0.72, bleed ? 1.3 : panel.people.length === 0 ? 3.2 : 2.3)
}

const stripPanel = (panel: Panel, onPage: Box, comic: Comic, faces: Faces, after: number, pencil: boolean): Drawn => {
  const side = panel.frame === 'bleed' ? 0 : SIDE
  const width = WIDTH - 2 * side
  const height = stripHeight(panel, onPage, width)
  // There is no room for large letters in a low panel, so balloons may rise into the gap above it.
  // `trim` takes away what stays empty at the top.
  const build = (rise: number, trim = 0): { at: PanelPlace; stage: Box } => {
    const box: Box = { x: side, y: rise - trim, w: width, h: height }
    const picture = panel.picture ? pictureBox(panel.picture, box, stripView(panel, onPage, box)) : null
    return {
      at: { panel, quad: quadOf(box), box, pictureBox: picture, heads: headsOf(panel, box, picture), placed: [], tight: false },
      stage: { x: Math.max(side, 12), y: (panel.frame === 'bleed' ? 30 : 0) - trim, w: WIDTH - 2 * Math.max(side, 12), h: rise + height - (panel.frame === 'bleed' ? 60 : 0) },
    }
  }
  const spoken = panel.words.some((w) => w.kind !== 'sound' && w.kind !== 'title' && w.kind !== 'caption')
  let best = { rise: 0, crowd: Infinity, trim: 0 }
  for (const rise of spoken ? [0, 90, 170, 260, 360, 480] : [0]) {
    const { at, stage } = build(rise)
    const s = { box: stage, heads: at.heads, em: STRIP_EM, capitals: comic.capitals, exact: false }
    const placed = place(faces, panel.words, s)
    const crowd = crowding(placed, s)
    const top = Math.min(rise, ...placed.map((p) => p.at.y - p.body.b - p.em * (p.words.kind === 'shout' ? 1.3 : 0.4)))
    if (crowd < best.crowd - 0.04) best = { rise, crowd, trim: Math.max(0, top) }
    if (crowd < 0.04) break
  }
  const { at, stage } = build(best.rise, best.trim)
  const { under, over, words } = paintPanel(at, faces, comic, { em: STRIP_EM, exact: false, pencil }, stage)
  const total = best.rise - best.trim + height + after
  return {
    width: WIDTH,
    height: total,
    marks: [{ kind: 'path', path: rect({ x: 0, y: 0, w: WIDTH, h: total + OVERLAP }), fill: lookOf(comic.look).ink.paper }, ...under, ...over, ...words],
    panels: [at],
  }
}

/** The same part of the picture as on the page. Where the strip has to cut much more away, it keeps the people. */
const stripView = (panel: Panel, onPage: Box, box: Box): Panel['view'] => {
  const figures = panel.picture?.figures ?? []
  const cut = (box.w / box.h / (onPage.w / onPage.h))
  if (figures.length === 0 || (cut > 0.7 && cut < 1.4)) return panel.view
  const b = bounds(figures.map((f) => f.mouth))
  // A little below the middle, so that there is air above for what they say.
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 - (0.12 * panel.picture!.width) / (box.w / box.h) / panel.picture!.height, zoom: panel.view?.zoom ?? 1 }
}

/** The comic as one column to scroll on a phone: one piece per panel. */
export const drawStrip = (comic: Comic, faces: Faces, pencil = false): Drawn[] =>
  comic.pages.flatMap((page) => {
    const quads = panelQuads(page.grid)
    return page.panels.map((panel, i) => stripPanel(panel, bounds(quads[i]!), comic, faces, i === page.panels.length - 1 ? PAGE_GAP : GAP, pencil))
  })
