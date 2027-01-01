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

const quadOf = (b: Box): Quad => [
  { x: b.x, y: b.y },
  { x: b.x + b.w, y: b.y },
  { x: b.x + b.w, y: b.y + b.h },
  { x: b.x, y: b.y + b.h },
]

/** The height of a panel in the strip: as on the page, but never a slit and never longer than a screen. */
const stripHeight = (panel: Panel, onPage: Box, width: number): number => {
  const shape = onPage.w / onPage.h
  return width / clamp(shape, panel.frame === 'bleed' ? 0.66 : 0.72, 2.3)
}

const stripPanel = (panel: Panel, onPage: Box, comic: Comic, faces: Faces, after: number): Drawn => {
  const side = panel.frame === 'bleed' ? 0 : SIDE
  const width = WIDTH - 2 * side
  const height = stripHeight(panel, onPage, width)
  // There is no room for large letters in a low panel, so balloons may rise into the gap above it.
  const build = (rise: number): { at: PanelPlace; stage: Box } => {
    const box: Box = { x: side, y: rise, w: width, h: height }
    const picture = panel.picture ? pictureBox(panel.picture, box, panel.view ?? middleOfPeople(panel)) : null
    return {
      at: { panel, quad: quadOf(box), box, pictureBox: picture, heads: headsOf(panel, box, picture), placed: [] },
      stage: { x: Math.max(side, 12), y: panel.frame === 'bleed' ? 30 : 0, w: WIDTH - 2 * Math.max(side, 12), h: rise + height - (panel.frame === 'bleed' ? 60 : 0) },
    }
  }
  const spoken = panel.words.some((w) => w.kind !== 'sound' && w.kind !== 'title' && w.kind !== 'caption')
  let best = { rise: 0, crowd: Infinity }
  for (const rise of spoken ? [0, 90, 170, 260, 360, 480] : [0]) {
    const { at, stage } = build(rise)
    const s = { box: stage, heads: at.heads, em: STRIP_EM, capitals: comic.capitals, exact: false }
    const crowd = crowding(place(faces, panel.words, s), s)
    if (crowd < best.crowd - 0.04) best = { rise, crowd }
    if (crowd < 0.04) break
  }
  const { at, stage } = build(best.rise)
  const { under, over, words } = paintPanel(at, faces, comic, { em: STRIP_EM, exact: false, pencil: false }, stage)
  const total = best.rise + height + after
  return {
    width: WIDTH,
    height: total,
    marks: [{ kind: 'path', path: rect({ x: 0, y: 0, w: WIDTH, h: total }), fill: lookOf(comic.look).ink.paper }, ...under, ...over, ...words],
    panels: [at],
  }
}

const middleOfPeople = (panel: Panel): Panel['view'] => {
  const f = panel.picture?.figures ?? []
  if (f.length === 0) return undefined
  const b = bounds(f.map((g) => g.mouth))
  return { x: b.x + b.w / 2, y: b.y + b.h / 2, zoom: 1 }
}

/** The comic as one column to scroll on a phone: one piece per panel. */
export const drawStrip = (comic: Comic, faces: Faces): Drawn[] =>
  comic.pages.flatMap((page) => {
    const quads = panelQuads(page.grid)
    return page.panels.map((panel, i) => stripPanel(panel, bounds(quads[i]!), comic, faces, i === page.panels.length - 1 ? PAGE_GAP : GAP))
  })
