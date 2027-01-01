import { mapPath, pt, type Box, type Path, type Pt } from '../comic/geometry.ts'
import type { Ink } from '../comic/looks.ts'
import { captionPath, neckPath, shoutPath, speechPath, tailPath, thoughtPath, trail } from '../lettering/balloons.ts'
import { glyphOutlines, runPath, type Faces } from '../lettering/font.ts'
import { posterScales, swing, type Placed } from '../lettering/place.ts'
import { blocks, tokens } from '../lettering/typeset.ts'
import type { Mark } from './marks.ts'

const move = (p: Path, by: Pt): Path => mapPath(p, (x, y) => pt(x + by.x, y + by.y))

/** What is to be seen in a panel, as a note at its foot. */
export const noteMarks = (faces: Faces, text: string, box: Box, colour: string): Mark[] => {
  const ts = tokens(faces, text, 'talk', false)
  if (ts.length === 0) return []
  const em = 17
  const lines = blocks(ts, false, 1.15, 20).find((b) => b.width * em <= box.w - 24)?.lines.slice(-Math.max(1, Math.floor((box.h * 0.4) / em))) ?? []
  const path = lines.flatMap((l, i) => l.runs.flatMap((r) => runPath(r.run, box.x + 12 + r.x * em, box.y + box.h - 12 - (lines.length - 1 - i) * em * 1.15, em)))
  // A white edge keeps the note readable on top of the sketch.
  return [
    { kind: 'path', path, fill: '#ffffff', stroke: '#ffffff', width: 7 },
    { kind: 'path', path, fill: colour },
  ]
}

const textPath = (p: Placed): Path => {
  const { block, em, at } = p
  const capHeight = 0.67
  return block.lines.flatMap((line, i) => {
    const middle = (i - (block.lines.length - 1) / 2) * block.leading
    const left = p.words.kind === 'caption' ? -block.width / 2 : -line.width / 2
    return line.runs.flatMap((r) => runPath(r.run, at.x + (left + r.x) * em, at.y + (middle + capHeight / 2) * em, em))
  })
}

/** Body and tail of a balloon as separate closed paths. */
const outlinesOf = (p: Placed, last: boolean): Path[] => {
  const { words, body, em, at, tip } = p
  const seed = words.id
  const to = tip ? pt(tip.x - at.x, tip.y - at.y) : null
  const out: Path[] = []
  if (words.kind === 'thought') out.push(thoughtPath(body, em, seed))
  else if (words.kind === 'shout') out.push(shoutPath(body, em, seed))
  else out.push(speechPath(body, seed))
  if (to && last) out.push(...(words.kind === 'thought' ? trail(body, to, em) : [tailPath(body, to, em, seed)]))
  return out.map((o) => move(o, at))
}

const soundMarks = (p: Placed, ink: Ink): Mark[] => {
  const { block, em, at, words } = p
  const title = words.kind === 'title'
  const { turn, letters } = swing(words)
  const scales = title ? posterScales(block) : block.lines.map(() => 1)
  const high = scales.reduce((s, k) => s + k * block.leading, 0)
  const angle = (turn * Math.PI) / 180
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const all: Path = []
  let top = -high / 2
  block.lines.forEach((line, i) => {
    const k = scales[i]!
    const base = top + k * (block.leading / 2 + 0.36)
    top += k * block.leading
    const count = line.runs.reduce((n, r) => n + r.run.glyphs.length, 0)
    let n = 0
    for (const r of line.runs) {
      for (const g of glyphOutlines(r.run)) {
        const t = count < 2 ? 0.5 : n / (count - 1)
        n++
        // A sound swells towards its end; a title stands still and only its letters dance a little.
        const size = k * (title ? 1 : 0.86 + 0.3 * t)
        const lean = ((letters() - 0.5) * (title ? 3 : 9) * Math.PI) / 180
        const drop = (letters() - 0.5) * (title ? 0.03 : 0.1) * k
        const mid = (-line.width / 2 + r.x + g.x + g.width / 2) * k
        const arch = title ? 0 : -Math.sin(t * Math.PI) * 0.06
        all.push(
          ...mapPath(g.path, (gx, gy) => {
            const [lx, ly] = [(gx - g.width / 2) * size, (gy + 0.36) * size]
            const x = (mid + lx * Math.cos(lean) - ly * Math.sin(lean)) * em
            const y = (base - 0.36 * k + drop + arch + lx * Math.sin(lean) + ly * Math.cos(lean)) * em
            return pt(at.x + x * c - y * s, at.y + x * s + y * c)
          }),
        )
      }
    }
  })
  const fill = words.colour ?? (title ? ink.title : ink.sounds[Math.floor(letters() * ink.sounds.length)]!)
  const depth = em * (title ? 0.055 : 0.07)
  return [
    { kind: 'path', path: move(all, pt(depth, depth)), fill: ink.line, stroke: ink.line, width: em * 0.17 },
    { kind: 'path', path: all, fill: ink.line, stroke: ink.line, width: em * 0.15 },
    { kind: 'path', path: all, fill },
  ]
}

/** Paints the lettering of one panel. Every balloon is a group of its own, so that it can be picked up. */
export const drawWords = (placed: Placed[], ink: Ink): Mark[] => {
  const groups: Mark[] = []
  placed.forEach((p, i) => {
    const { words, em } = p
    const marks: Mark[] = []
    if (words.kind === 'sound' || words.kind === 'title') {
      groups.push({ kind: 'group', of: 'words', id: words.id, marks: soundMarks(p, ink) })
      return
    }
    if (words.kind === 'caption') {
      const path = move(captionPath(p.body, em, words.id), p.at)
      marks.push({ kind: 'path', path, fill: words.colour ?? ink.caption, stroke: ink.line, width: em * 0.1 })
    } else {
      // Outlines of the whole chain first, then the fills on top: balloon, tail and neck become one shape.
      const chain = [i]
      for (let k = i + 1; k < placed.length && placed[k]!.joins === chain[chain.length - 1]; k++) chain.push(k)
      const outline = (k: number): Path[] => outlinesOf(placed[k]!, placed[k + 1]?.joins !== k)
      const neck = (k: number): Path[] => (placed[k + 1]?.joins === k ? [neckPath(placed[k]!.at, placed[k + 1]!.at, em)] : [])
      const width = em * (words.kind === 'shout' ? 0.3 : 0.24)
      const dash: [number, number] | undefined = words.kind === 'whisper' ? [em * 0.42, em * 0.3] : undefined
      if (p.joins === null) {
        for (const path of chain.flatMap((k) => [...outline(k), ...neck(k)])) marks.push({ kind: 'path', path, stroke: ink.line, width, ...(dash ? { dash } : {}) })
      }
      for (const path of [...outline(i), ...neck(i)]) marks.push({ kind: 'path', path, fill: words.colour ?? ink.balloon })
    }
    marks.push({ kind: 'path', path: textPath(p), fill: words.kind === 'whisper' ? '#555555' : ink.line })
    groups.push({ kind: 'group', of: 'words', id: words.id, marks })
  })
  return groups
}
