import { bounds, clamp, polygon, pt, rect, smooth, type Box, type Pt, type Quad } from '../comic/geometry.ts'
import { MARGIN, PAGE, panelQuads, toPaperEdge } from '../comic/grid.ts'
import { lookOf } from '../comic/looks.ts'
import type { Comic, Page, Panel, Picture, View } from '../comic/types.ts'
import type { Faces } from '../lettering/font.ts'
import { isTight, place, type Head, type Placed } from '../lettering/place.ts'
import type { Mark } from './marks.ts'
import { noteMarks } from './words.ts'
import { drawWords } from './words.ts'

/** Size of normal lettering on the page, in page units: about 9 point in the folded booklet. */
export const PAGE_EM = 25
/** Everything in this colour is a pencil line for the maker and is never printed. */
export const PENCIL = '#7cc4e6'
const PENCIL_TEXT = '#3b93bd'

/** Lettering keeps clear of the paper edge, where printers cut or cannot print. */
const SAFE: Box = { x: MARGIN, y: MARGIN, w: PAGE.w - MARGIN * 2, h: PAGE.h - MARGIN * 2 }

export type PanelPlace = {
  panel: Panel
  quad: Quad
  box: Box
  /** Where the whole picture lies, also the parts outside the panel. */
  pictureBox: Box | null
  heads: Head[]
  placed: Placed[]
  /** See isTight(). */
  tight: boolean
}

export type Drawn = { width: number; height: number; marks: Mark[]; panels: PanelPlace[] }

/** The picture is scaled until it covers the panel, then moved to the wanted part. */
export const pictureBox = (picture: Picture, box: Box, view: View | undefined): Box => {
  const v = view ?? { x: 0.5, y: 0.5, zoom: 1 }
  const k = Math.max(box.w / picture.width, box.h / picture.height) * Math.max(1, v.zoom)
  const [w, h] = [picture.width * k, picture.height * k]
  return {
    x: clamp(box.x + box.w / 2 - v.x * w, box.x + box.w - w, box.x),
    y: clamp(box.y + box.h / 2 - v.y * h, box.y + box.h - h, box.y),
    w,
    h,
  }
}

/** Where the people stand as long as no picture says better: from left to right, as large as the shot wants. */
export const sketchHeads = (panel: Panel, box: Box): Head[] => {
  const n = panel.people.length
  const unit = Math.min(box.w / Math.max(1, n), box.h)
  const [r, y] = panel.shot === 'close' ? [unit * 0.24, 0.62] : panel.shot === 'middle' ? [unit * 0.14, 0.6] : [unit * 0.07, 0.72]
  return panel.people.map((who, i) => ({ who, r, mouth: pt(box.x + (box.w * (i + 0.5 + (n === 1 ? 0.08 : 0))) / n, box.y + box.h * y) }))
}

export const headsOf = (panel: Panel, box: Box, at: Box | null): Head[] => {
  if (!panel.picture || !at || panel.picture.figures.length === 0) return sketchHeads(panel, box)
  return panel.picture.figures.map((f) => ({ who: f.who, mouth: pt(at.x + f.mouth.x * at.w, at.y + f.mouth.y * at.h), r: f.head * at.w }))
}

/** The largest upright box inside a leaning panel. Lettering stays in here. */
export const upright = (q: Quad, safe: Box): Box => {
  const [tl, tr, br, bl] = q
  const [x, y] = [Math.max(tl.x, bl.x, safe.x), Math.max(tl.y, tr.y, safe.y)]
  return { x, y, w: Math.min(tr.x, br.x, safe.x + safe.w) - x, h: Math.min(bl.y, br.y, safe.y + safe.h) - y }
}

/** A few pencil lines that show who stands where. */
const sketch = (heads: Head[], box: Box): Mark[] => {
  const line = (pts: Pt[]): Mark => ({ kind: 'path', path: pts.map((p, i) => [i === 0 ? 'M' : 'L', p.x, p.y]), stroke: PENCIL, width: 2.2 })
  const floor = box.y + box.h
  return heads.flatMap((h) => {
    const c = pt(h.mouth.x, h.mouth.y - h.r * 0.45)
    const head = smooth(Array.from({ length: 10 }, (_, i) => pt(c.x + Math.cos((i / 10) * 2 * Math.PI) * h.r * 0.85, c.y + Math.sin((i / 10) * 2 * Math.PI) * h.r)))
    const neck = c.y + h.r
    const hip = Math.min(floor, neck + h.r * 4)
    return [
      { kind: 'path', path: head, stroke: PENCIL, width: 2.6 } satisfies Mark,
      line([pt(c.x - h.r * 0.8, c.y + h.r * 0.05), pt(c.x + h.r * 0.8, c.y + h.r * 0.05)]),
      line([pt(c.x, c.y - h.r * 0.95), pt(c.x, c.y + h.r * 0.95)]),
      line([pt(c.x - h.r * 0.9, hip), pt(c.x - h.r * 1.5, neck + h.r * 0.5), pt(c.x - h.r * 0.3, neck + h.r * 0.1), pt(c.x + h.r * 0.3, neck + h.r * 0.1), pt(c.x + h.r * 1.5, neck + h.r * 0.5), pt(c.x + h.r * 0.9, hip)]),
    ]
  })
}

/** A caption that says what one sees needs no note with the same words. */
const toldAlready = (panel: Panel): boolean => panel.words.map((w) => w.text).join(' ').includes(panel.scene)

export type Style = {
  /** Size of normal lettering. */
  em: number
  /** Balloons stand exactly where they were put. */
  exact: boolean
  /** Shows the pencil sketch in panels without a picture. In print they stay white, to be drawn in by hand. */
  pencil: boolean
}

export const paintPanel = (at: PanelPlace, faces: Faces, comic: Comic, { em, exact, pencil }: Style, safe: Box): { under: Mark[]; over: Mark[]; words: Mark[] } => {
  const { panel, quad, box } = at
  const { ink } = lookOf(comic.look)
  const path = polygon(quad)
  const inside: Mark[] = []
  if (panel.picture && at.pictureBox) inside.push({ kind: 'picture', picture: panel.picture, box: at.pictureBox, clip: path })
  else {
    inside.push({ kind: 'path', path, fill: '#ffffff' })
    if (pencil) inside.push(...sketch(at.heads, box), ...(toldAlready(panel) ? [] : noteMarks(faces, panel.scene, box, PENCIL_TEXT)))
  }
  const line = panel.picture || !pencil ? ink.line : PENCIL
  if ((panel.frame ?? 'line') === 'line' || (!panel.picture && pencil)) inside.push({ kind: 'path', path, stroke: line, width: em * 0.15 })
  const stage = { box: exact ? upright(quad, safe) : safe, heads: at.heads, em, capitals: comic.capitals, exact }
  at.placed = place(faces, panel.words, stage)
  // Nobody has said where the heads are in a photo of one's own.
  const known = !panel.picture || panel.picture.figures.length > 0
  at.tight = isTight(at.placed, known ? stage : { ...stage, heads: [] })
  const over: Mark[] = panel.front && at.pictureBox ? [{ kind: 'picture', picture: panel.front, box: at.pictureBox, clip: null }] : []
  return { under: [{ kind: 'group', of: 'panel', id: panel.id, marks: inside }], over, words: drawWords(at.placed, ink) }
}

/** `pencil` is for the maker's eyes. `onPaper` leaves the page white, because the paper brings its own colour. */
export const drawPage = (comic: Comic, page: Page, faces: Faces, { pencil = false, onPaper = false } = {}): Drawn => {
  const paper = onPaper ? '#ffffff' : lookOf(comic.look).ink.paper
  const quads = panelQuads(page.grid)
  const panels = page.panels.map((panel, i): PanelPlace => {
    const quad = panel.frame === 'bleed' ? toPaperEdge(quads[i]!) : quads[i]!
    const box = bounds(quad)
    const at = panel.picture ? pictureBox(panel.picture, box, panel.view) : null
    return { panel, quad, box, pictureBox: at, heads: headsOf(panel, box, at), placed: [], tight: false }
  })
  const painted = panels.map((p) => paintPanel(p, faces, comic, { em: PAGE_EM, exact: true, pencil }, SAFE))
  return {
    width: PAGE.w,
    height: PAGE.h,
    marks: [
      { kind: 'path', path: rect({ x: 0, y: 0, w: PAGE.w, h: PAGE.h }), fill: paper },
      ...painted.flatMap((p) => p.under),
      ...painted.flatMap((p) => p.over),
      ...painted.flatMap((p) => p.words),
    ],
    panels,
  }
}
