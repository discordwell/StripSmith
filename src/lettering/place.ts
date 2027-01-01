import { clamp, dice, distance, grow, mixPt, overlap, pt, type Box, type Pt } from '../comic/geometry.ts'
import type { Words, WordsKind } from '../comic/types.ts'
import { bodyFor, reach, type Body } from './balloons.ts'
import type { Faces, Voice } from './font.ts'
import { blocks, tokens, type Block } from './typeset.ts'

export type Head = { who: string; mouth: Pt; r: number }

/** Where lettering may go: one panel, in page units. */
export type Stage = {
  box: Box
  heads: Head[]
  /** Size of normal lettering. */
  em: number
  capitals: boolean
  /** Hand-placed words keep their place exactly (page) or are only drawn towards it (strip, where panels have another shape). */
  exact: boolean
}

export type Placed = {
  words: Words
  block: Block
  body: Body
  em: number
  at: Pt
  /** Tip of the tail in page units. Null = no tail. */
  tip: Pt | null
  /** Index of the balloon before it that it hangs on to: same speaker, no one in between. */
  joins: number | null
}

const SIZE: Record<WordsKind, number> = { speech: 1, thought: 1, shout: 1.22, whisper: 0.88, caption: 0.96, sound: 1, title: 1 }
const voiceOf = (k: WordsKind): Voice => (k === 'sound' || k === 'title' ? 'sound' : k === 'shout' ? 'loud' : 'talk')
const isBalloon = (k: WordsKind): boolean => k === 'speech' || k === 'thought' || k === 'shout' || k === 'whisper'

/** How much each line of a title is blown up so that all lines are about equally wide, as on a poster. */
export const posterScales = (block: Block): number[] => block.lines.map((l) => Math.min(1.7, block.width / l.width))

type Shape = { block: Block; body: Body; em: number; cost: number }

/** `crowd` makes sounds smaller when there are several in one panel. */
const shapes = (faces: Faces, w: Words, stage: Stage, shrink: number, crowd: number): Shape[] => {
  const { box } = stage
  const voice = voiceOf(w.kind)
  const big = w.kind === 'sound' || w.kind === 'title'
  const em = stage.em * SIZE[w.kind] * (w.size ?? 1) * shrink
  const ts = tokens(faces, w.text, voice, stage.capitals, big ? Infinity : (box.w * 0.94) / em - 1.6)
  if (ts.length === 0) return []
  if (big) {
    const [wide, high] = w.kind === 'title' ? [0.9, 0.36] : [0.52, 0.3]
    const options = blocks(ts, false, 0.86, w.kind === 'title' ? 3 : 2).map((block): Shape => {
      const title = w.kind === 'title'
      const height = title ? posterScales(block).reduce((sum, k) => sum + k * block.leading, 0) : block.height
      const em = Math.min((box.w * wide) / block.width, (box.h * high) / height, title ? Infinity : box.w * 0.16 + stage.em) * (w.size ?? 1) * (title ? 1 : crowd)
      return { block, em, body: { a: (block.width * em) / 2, b: (height * em) / 2 }, cost: -block.width * height * em * em }
    })
    return options.sort((p, q) => p.cost - q.cost).slice(0, 1)
  }
  const caption = w.kind === 'caption'
  const leading = stage.capitals ? 1.02 : 1.14
  const found = blocks(ts, !caption, leading)
    .map((block): Shape => {
      const lines = block.lines.map((l, i) => {
        const middle = (i - (block.lines.length - 1) / 2) * leading
        return { half: l.width / 2, top: middle - 0.36, bottom: middle + 0.36 }
      })
      const [px, py] = w.kind === 'shout' ? [0.62, 0.42] : w.kind === 'thought' ? [0.55, 0.42] : [0.42, 0.34]
      const body = caption ? { a: block.width / 2 + 0.55, b: block.height / 2 + 0.34 } : bodyFor(lines, px, py)
      const ratio = body.a / body.b
      const wanted = caption ? 3.4 : 1.7
      const worst = Math.max(...block.lines.map((l) => block.width - l.width)) / block.width
      // A tiny word alone on a line looks like a mistake.
      const lonely = block.lines.length > 2 ? block.lines.filter((l) => l.width < 2.4).length : 0
      const cost = body.a * body.b * (1 + 0.5 * Math.abs(Math.log(ratio / wanted)) + 0.22 * lonely) * (caption ? 1 + 0.35 * worst : 1)
      return { block, em, body: { a: body.a * em, b: body.b * em }, cost }
    })
    .sort((p, q) => p.cost - q.cost)
  // A few words on a caption stay on one line.
  const short = found.find((s) => caption && s.block.lines.length === 1 && s.block.width < 11 && s.body.a * 2 < box.w * 0.7)
  if (short) return [{ ...short, cost: 0 }]
  const kept = stage.exact && w.at && w.lines ? found.filter((s) => s.block.lines.length === w.lines) : []
  if (kept.length > 0) return [{ ...kept[0]!, cost: 0 }]
  const points = w.kind === 'shout' ? em * 1.1 : 0
  const fits = found.filter((s) => s.body.a * 2 + points <= box.w * 0.97 && s.body.b * 2 <= box.h * 0.92)
  const least = found[0]?.cost ?? 1
  const narrowest = [...found].sort((p, q) => p.body.a - q.body.a).slice(0, 1)
  return (fits.length > 0 ? fits : narrowest).slice(0, 4).map((s) => ({ ...s, cost: s.cost / least - 1 }))
}

const boxAt = (at: Pt, b: Body): Box => ({ x: at.x - b.a, y: at.y - b.b, w: b.a * 2, h: b.b * 2 })
/** The points of a shout reach further than its body. */
const hull = (w: Words, at: Pt, b: Body, em: number): Box => grow(boxAt(at, b), w.kind === 'shout' ? em * 0.75 : 0)

/** The tail points at the mouth, stops just outside the head, and never grows into a pole. */
const tipFor = (at: Pt, body: Body, head: Head, em: number): Pt => {
  const way = distance(at, head.mouth) || 1
  const from = reach(body, pt(head.mouth.x - at.x, head.mouth.y - at.y))
  const free = way - from
  // Where the line from the balloon to the mouth enters the head, which is an oval with the mouth in its lower third.
  const [dx, dy] = [(at.x - head.mouth.x) / way, (at.y - head.mouth.y) / way]
  const [rx, ry, up] = [head.r * 1.02, head.r * 1.22, head.r * 0.45]
  const [a, b, c] = [(dx / rx) ** 2 + (dy / ry) ** 2, (2 * dy * up) / ry ** 2, (up / ry) ** 2 - 1]
  const edge = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a)
  const end = from + clamp(free - edge - em * 0.25, Math.min(free * 0.6, em * 1.1), em * 7)
  return mixPt(at, head.mouth, end / way)
}

const outsideTip = (at: Pt, body: Body, box: Box): Pt => {
  const left = at.x - box.x < box.x + box.w - at.x
  const y = clamp(at.y + body.b * 1.1, box.y, box.y + box.h)
  return pt(left ? box.x : box.x + box.w, y)
}

type State = { placed: Placed[]; cost: number }

const costOf = (w: Words, s: Shape, at: Pt, head: Head | undefined, state: State, stage: Stage, place: number, count: number, standing: Box[]): number => {
  const { box, heads, em } = stage
  let cost0 = 0
  const mine = hull(w, at, s.body, s.em)
  const area = mine.w * mine.h
  for (const b of standing) {
    const hit = overlap(mine, b)
    if (hit > 0) cost0 += 30 + (60 * hit) / Math.min(area, b.w * b.h)
  }
  const [fx, fy] = [(at.x - box.x) / box.w, (at.y - box.y) / box.h]
  // What sticks out of the panel counts for a balloon that a person has placed: of two shapes the one that fits is taken.
  let cost = cost0 + s.cost * 1.2 + (isBalloon(w.kind) && w.kind !== 'shout' ? 25 * (1 - overlap(mine, box) / area) : 0)

  for (const h of heads) {
    const face: Box = { x: h.mouth.x - h.r, y: h.mouth.y - h.r * 1.5, w: h.r * 2, h: h.r * 2.1 }
    cost += (40 * overlap(mine, face)) / Math.min(area, face.w * face.h)
    const trunk: Box = { x: h.mouth.x - h.r * 1.5, y: h.mouth.y + h.r * 0.5, w: h.r * 3, h: Math.max(0, box.y + box.h - h.mouth.y) }
    cost += (3 * overlap(mine, trunk)) / area
  }

  state.placed.forEach((p, i) => {
    const theirs = hull(p.words, p.at, p.body, p.em)
    const pair = i === state.placed.length - 1 && w.who !== undefined && p.words.who === w.who && p.words.kind === w.kind
    const hit = overlap(grow(mine, pair ? -em * 0.35 : em * 0.2), theirs)
    if (hit > 0) cost += 30 + (60 * hit) / Math.min(area, theirs.w * theirs.h)
    if (w.kind === 'sound' || w.kind === 'title' || p.words.kind === 'sound' || p.words.kind === 'title') return
    // One reads left to right, then down. The later balloon is lower, or level and further right.
    const below = mine.y - (theirs.y + theirs.h * 0.45)
    const right = at.x - p.at.x
    const ok = below >= 0 || (right > 0 && mine.y >= theirs.y - theirs.h * 0.15)
    if (!ok) cost += 45
    else if (right < 0 && below < theirs.h * 0.3) cost += 6
    // Right under the balloon before last, closer than the last one: then it would be read second.
    const last = state.placed[state.placed.length - 1]!
    if (i === state.placed.length - 2 && !pair && below < em * 2.5 && Math.abs(right) < (mine.w + theirs.w) * 0.35 && last.at.x > p.at.x) cost += 7
    if (pair) cost += (distance(at, p.at) / (theirs.h + mine.h)) * 1.6
    if (p.tip && overlap(mine, { x: Math.min(p.tip.x, p.at.x), y: p.at.y, w: Math.abs(p.tip.x - p.at.x) + 1, h: Math.max(1, p.tip.y - p.at.y) }) > 0) cost += 5
  })

  if (w.at) return cost * 0.2 + 30 * Math.hypot(fx - w.at.x, fy - w.at.y)

  if (w.kind === 'caption') {
    const top = Math.min(fy, 1 - fy) === fy
    const wantTop = place < count - 1 || count === 1
    const side = Math.min(mine.x - box.x, box.x + box.w - mine.x - mine.w) / box.w
    const wrongSide = wantTop ? mine.x - box.x : box.x + box.w - mine.x - mine.w
    return cost + side * 30 + (top === wantTop ? 0 : 4) + (wantTop ? fy : 1 - fy) * 8 + (wrongSide / box.w) * 2
  }
  if (w.kind === 'title') return cost + Math.abs(fx - 0.5) * 30 + fy * 12
  if (w.kind === 'sound') {
    // Sounds that follow each other tumble down the panel from left to right.
    const sounds = count - state.placed.length + state.placed.filter((p) => p.words.kind === 'sound').length
    const nth = state.placed.filter((p) => p.words.kind === 'sound').length
    const t = sounds > 1 ? nth / (sounds - 1) : 0.5
    return cost + Math.abs(fx - (sounds > 1 ? 0.25 + 0.5 * t : 0.5)) * (sounds > 1 ? 9 : 1.5) + Math.abs(fy - (sounds > 1 ? 0.3 + 0.45 * t : 0.55)) * (sounds > 1 ? 9 : 2)
  }

  cost += fy * 3.4
  if (head) {
    const tip = tipFor(at, s.body, head, em)
    const gap = distance(at, head.mouth) - reach(s.body, pt(head.mouth.x - at.x, head.mouth.y - at.y))
    cost += Math.abs(at.x - head.mouth.x) / box.w * 5
    cost += Math.max(0, gap / em - 5) * 0.35 + Math.max(0, 1.4 - gap / em) * 4
    // A balloon under its speaker reads badly.
    if (at.y > head.mouth.y) cost += 5
    for (let t = 0.2; t <= 1; t += 0.2) {
      const p = mixPt(at, tip, t)
      if (heads.some((h) => h !== head && distance(p, h.mouth) < h.r)) cost += 7
      if (state.placed.some((q) => Math.abs(p.x - q.at.x) < q.body.a && Math.abs(p.y - q.at.y) < q.body.b)) cost += 5
    }
  } else cost += Math.min(fx, 1 - fx) * 2
  return cost
}

const spread = (lo: number, hi: number, n: number): number[] =>
  hi <= lo ? [(lo + hi) / 2] : Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1))

const BEAM = 14

/**
 * Finds a place for every balloon of a panel: in reading order from the top, on the side of the
 * speaker, off the faces, tails uncrossed. The same panel always gives the same answer.
 */
export const place = (faces: Faces, words: Words[], stage: Stage): Placed[] => {
  const { box, heads } = stage
  const list = words.filter((w) => w.text.trim() !== '')
  const order = [...list.filter((w) => w.kind !== 'sound'), ...list.filter((w) => w.kind === 'sound')]
  const inOrder = order.filter((w) => w.kind !== 'sound' && w.kind !== 'title').length
  const spoken = order.filter((w) => w.kind !== 'sound').length
  let best: State = { placed: [], cost: Infinity }

  for (const shrink of [1, 0.9, 0.8, 0.7]) {
    let states: State[] = [{ placed: [], cost: 0 }]
    order.forEach((w, k) => {
      const options = shapes(faces, w, stage, shrink, 1 / Math.sqrt(Math.max(1, (order.length - spoken) * 0.8)))
      const head = heads.find((h) => h.who === w.who)
      const next: State[] = []
      const standing = !stage.exact || w.at ? [] : order.slice(k + 1).flatMap((o) => {
        const s = o.at ? shapes(faces, o, stage, shrink, 1)[0] : undefined
        return s ? [hull(o, pt(box.x + o.at!.x * box.w, box.y + o.at!.y * box.h), s.body, s.em)] : []
      })
      for (const s of options) {
        // On a page the points of a shout may break the frame. In the strip they would be cut off.
        const inset = w.kind === 'caption' ? stage.em * (stage.exact ? -0.1 : 0.14) : w.kind === 'sound' ? (stage.exact ? 0 : s.em * 0.3) : w.kind === 'shout' && !stage.exact ? stage.em * 1.25 : stage.em * 0.3
        const put = w.at && stage.exact ? pt(box.x + w.at.x * box.w, box.y + w.at.y * box.h) : null
        // A balloon that has only grown stays in its panel. One that a person has put over the frame stays there.
        const fixed =
          put && !w.hand && isBalloon(w.kind)
            ? pt(clamp(put.x, box.x + s.body.a - stage.em, box.x + box.w - s.body.a + stage.em), clamp(put.y, box.y + s.body.b - stage.em, box.y + box.h - s.body.b + stage.em))
            : put
        const xs = fixed ? [fixed.x] : spread(box.x + s.body.a + inset, box.x + box.w - s.body.a - inset, w.kind === 'caption' ? 5 : 11)
        const ys = fixed ? [fixed.y] : spread(box.y + s.body.b + inset, box.y + box.h - s.body.b - inset, 11)
        for (const state of states) {
          for (const x of xs) {
            for (const y of ys) {
              const at = pt(x, y)
              const cost = state.cost + costOf(w, s, at, head, state, stage, k, w.kind === 'sound' ? order.length : inOrder, standing)
              if (next.length >= BEAM * 8 && cost > next[next.length - 1]!.cost) continue
              const before = state.placed[state.placed.length - 1]
              const joins = before && isBalloon(w.kind) && w.who !== undefined && before.words.who === w.who && before.words.kind === w.kind && distance(before.at, at) < (before.body.b + s.body.b) * 1.9 + s.body.a * 0.3
              const tip = !isBalloon(w.kind) ? null : w.tip ? pt(box.x + w.tip.x * box.w, box.y + w.tip.y * box.h) : head ? tipFor(at, s.body, head, s.em) : w.who === undefined && w.kind !== 'speech' ? null : outsideTip(at, s.body, box)
              next.push({ cost, placed: [...state.placed, { words: w, block: s.block, body: s.body, em: s.em, at, tip, joins: joins ? state.placed.length - 1 : null }] })
              if (next.length > BEAM * 10) next.sort((p, q) => p.cost - q.cost).splice(BEAM * 8)
            }
          }
        }
      }
      if (next.length > 0) {
        next.sort((p, q) => p.cost - q.cost)
        states = next.slice(0, BEAM)
      }
    })
    const first = states[0]!
    if (first.cost + (1 - shrink) * 60 < best.cost) best = { ...first, cost: first.cost + (1 - shrink) * 60 }
    if (first.cost < 25) break
  }
  return best.placed
}

/** How badly the lettering of a panel fits: 0 = no balloon is small, on a face, on another balloon or too close to its speaker for a tail. */
export const crowding = (placed: Placed[], stage: Stage): number => {
  let sum = 0
  placed.forEach((p, i) => {
    const mine = boxAt(p.at, p.body)
    if (isBalloon(p.words.kind) || p.words.kind === 'caption') sum += Math.max(0, 1 - p.em / (stage.em * SIZE[p.words.kind] * (p.words.size ?? 1))) * 3
    for (const h of stage.heads) sum += (overlap(mine, { x: h.mouth.x - h.r, y: h.mouth.y - h.r * 1.5, w: h.r * 2, h: h.r * 2.1 }) / (h.r * h.r * 4)) * 2
    const head = isBalloon(p.words.kind) ? stage.heads.find((h) => h.who === p.words.who) : undefined
    if (head && distance(p.at, head.mouth) - reach(p.body, pt(head.mouth.x - p.at.x, head.mouth.y - p.at.y)) < head.r + stage.em * (p.words.kind === 'shout' ? 2.2 : 0.9)) sum += 0.12
    // Beside the speaker is second best to above.
    if (head && (p.at.y > head.mouth.y - head.r * 1.3 || Math.abs(p.at.x - head.mouth.x) > p.body.a + head.r * 0.3)) sum += 0.08
    for (const q of placed.slice(0, i)) sum += overlap(mine, boxAt(q.at, q.body)) / Math.min(mine.w * mine.h, q.body.a * q.body.b * 4)
  })
  return sum
}

/** True when something can no longer be seen or read: eyes and mouth under a balloon, words under other words, or very small ones. */
export const isTight = (placed: Placed[], stage: Stage): boolean =>
  placed.some((p, i) => {
    const mine = boxAt(p.at, p.body)
    if (isBalloon(p.words.kind) && p.em < stage.em * SIZE[p.words.kind] * (p.words.size ?? 1) * 0.75) return true
    if (stage.heads.some((h) => overlap(mine, { x: h.mouth.x - h.r * 0.6, y: h.mouth.y - h.r * 0.8, w: h.r * 1.2, h: h.r }) > h.r * h.r * 0.36)) return true
    return placed.slice(0, i).some((q) => overlap(mine, boxAt(q.at, q.body)) > 0.14 * Math.min(mine.w * mine.h, q.body.a * q.body.b * 4))
  })

/** Angle and lettering swing of a sound. */
export const swing = (w: Words): { turn: number; letters: () => number } => {
  const roll = dice(w.id + w.text)
  return { turn: w.turn ?? (w.kind === 'title' ? 0 : -4 - roll() * 8), letters: roll }
}
