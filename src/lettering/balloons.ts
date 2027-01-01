import { dice, pt, smooth, type Cmd, type Path, type Pt } from '../comic/geometry.ts'

/** Body of a balloon around its middle: half width, half height, and how square it is (2 = ellipse). */
export type Body = { a: number; b: number }
const SQUARE = 2.45

const edge = ({ a, b }: Body, angle: number): Pt => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const r = (Math.abs(c / a) ** SQUARE + Math.abs(s / b) ** SQUARE) ** (-1 / SQUARE)
  return pt(c * r, s * r)
}

/** Distance from the middle to the edge in the direction of a point. */
export const reach = (body: Body, to: Pt): number => {
  const p = edge(body, Math.atan2(to.y, to.x))
  return Math.hypot(p.x, p.y)
}

/** The smallest body that holds lines of the given half widths, with room around them. */
export const bodyFor = (lines: { half: number; top: number; bottom: number }[], padX: number, padY: number): Body => {
  let best: Body = { a: 1, b: 1 }
  let least = Infinity
  for (let ratio = 0.55; ratio < 4.5; ratio *= 1.06) {
    let b = 0
    for (const l of lines) {
      for (const y of [l.top - padY, l.bottom + padY]) {
        b = Math.max(b, (((l.half + padX) / ratio) ** SQUARE + Math.abs(y) ** SQUARE) ** (1 / SQUARE))
      }
    }
    const area = ratio * b * b * (1 + 0.12 * Math.abs(Math.log(ratio / 1.5)))
    if (area < least) {
      least = area
      best = { a: ratio * b, b }
    }
  }
  return best
}

/** Points round the body that stand close where it bends and wide where it is flat. */
const around = ({ a, b }: Body, count: number, start: number, f: (p: Pt) => Pt): Pt[] =>
  Array.from({ length: count }, (_, i) => {
    const t = start + (i / count) * Math.PI * 2
    const bow = (v: number): number => Math.sign(v) * Math.abs(v) ** (2 / SQUARE)
    return f(pt(a * bow(Math.cos(t)), b * bow(Math.sin(t))))
  })

const perimeter = ({ a, b }: Body): number => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) * 1.04

export const speechPath = (body: Body, seed: string): Path => {
  const roll = dice(seed)
  return smooth(
    around(body, 24, 0, (p) => {
      const k = 1 + (roll() - 0.5) * 0.014
      return pt(p.x * k, p.y * k)
    }),
  )
}

/** A cloud: bumps all the way round. */
export const thoughtPath = (body: Body, em: number, seed: string): Path => {
  const roll = dice(seed)
  const count = Math.max(8, Math.round(perimeter(body) / (em * 1.75)))
  const start = roll() * 0.5
  const pts = around(body, count, start, (p) => pt(p.x * 0.99, p.y * 0.99))
  const out: Path = [['M', pts[0]!.x, pts[0]!.y]]
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % count]!
    const [dx, dy] = [q.x - p.x, q.y - p.y]
    const bulge = 0.5 + roll() * 0.12
    // Outward is to the right of the direction of travel, which runs clockwise on the page.
    const [nx, ny] = [dy * bulge, -dx * bulge]
    out.push(['C', p.x + nx + dx * 0.05, p.y + ny + dy * 0.05, q.x + nx - dx * 0.05, q.y + ny - dy * 0.05, q.x, q.y])
  })
  out.push(['Z'])
  return out
}

/** A burst: long and short points with hollow sides. */
export const shoutPath = (body: Body, em: number, seed: string): Path => {
  const roll = dice(seed)
  const count = Math.max(11, Math.round(perimeter(body) / (em * 1.25)))
  const start = roll()
  const dents = around(body, count, start, (p) => p)
  const out: Path = []
  for (let i = 0; i < count; i++) {
    const [inner, next] = [dents[i]!, dents[(i + 1) % count]!]
    const t = 0.5 + (roll() - 0.5) * 0.35
    const e = pt(inner.x + (next.x - inner.x) * t, inner.y + (next.y - inner.y) * t)
    const length = Math.hypot(e.x, e.y)
    const k = 1 + (em * (0.55 + roll() * 0.65)) / length
    const tip = pt(e.x * k, e.y * k)
    if (i === 0) out.push(['M', inner.x, inner.y])
    out.push(hollow(inner, tip, 0.16), hollow(tip, next, 0.16))
  }
  out.push(['Z'])
  return out
}

/** A side that sinks towards the middle of the balloon. */
const hollow = (p: Pt, q: Pt, depth: number): Cmd => {
  const m = pt((p.x + q.x) / 2, (p.y + q.y) / 2)
  const c = pt(m.x * (1 - depth * 0.35), m.y * (1 - depth * 0.35))
  return ['C', p.x + (c.x - p.x) * 0.66, p.y + (c.y - p.y) * 0.66, q.x + (c.x - q.x) * 0.66, q.y + (c.y - q.y) * 0.66, q.x, q.y]
}

/** A tail from inside the body to the tip, with a light bend. */
export const tailPath = (body: Body, tip: Pt, em: number, seed: string): Path => {
  const length = Math.hypot(tip.x, tip.y) || 1
  const [ux, uy] = [tip.x / length, tip.y / length]
  const from = reach(body, tip)
  const root = Math.max(0, from - em * 0.9)
  const half = Math.min(em * 0.62, body.a * 0.4)
  const base = pt(ux * root, uy * root)
  const side = pt(-uy, ux)
  const bend = (dice(seed + 'tail')() > 0.5 ? 1 : -1) * Math.min(em * 0.7, (length - from) * 0.16)
  const mid = (share: number, off: number): Pt =>
    pt(base.x + (tip.x - base.x) * share + side.x * (bend + off), base.y + (tip.y - base.y) * share + side.y * (bend + off))
  const [l, r] = [pt(base.x + side.x * half, base.y + side.y * half), pt(base.x - side.x * half, base.y - side.y * half)]
  const [ml, mr] = [mid(0.55, half * 0.42), mid(0.55, -half * 0.42)]
  return [
    ['M', l.x, l.y],
    ['C', (l.x + ml.x) / 2, (l.y + ml.y) / 2, ml.x, ml.y, tip.x, tip.y],
    ['C', mr.x, mr.y, (r.x + mr.x) / 2, (r.y + mr.y) / 2, r.x, r.y],
    ['Z'],
  ]
}

const bubble = (c: Pt, r: number): Path =>
  smooth(Array.from({ length: 8 }, (_, i) => pt(c.x + Math.cos((i * Math.PI) / 4) * r * 1.15, c.y + Math.sin((i * Math.PI) / 4) * r)))

/** Small bubbles from a thought to the head. */
export const trail = (body: Body, tip: Pt, em: number): Path[] => {
  const from = reach(body, tip)
  const length = Math.hypot(tip.x, tip.y) || 1
  const gap = Math.max(em * 0.8, length - from)
  return [0.24, 0.6, 0.94].map((t, i) => {
    const d = from + gap * t
    return bubble(pt((tip.x / length) * d, (tip.y / length) * d), em * [0.46, 0.32, 0.2][i]!)
  })
}

/** The neck between two balloons of the same speaker. */
export const neckPath = (from: Pt, to: Pt, em: number): Path => {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const side = pt((-(to.y - from.y) / length) * em * 0.75, ((to.x - from.x) / length) * em * 0.75)
  return [
    ['M', from.x + side.x, from.y + side.y],
    ['L', to.x + side.x, to.y + side.y],
    ['L', to.x - side.x, to.y - side.y],
    ['L', from.x - side.x, from.y - side.y],
    ['Z'],
  ]
}

/** A caption box, cut by hand: no side is quite straight. */
export const captionPath = ({ a, b }: Body, em: number, seed: string): Path => {
  const roll = dice(seed)
  const j = (): number => (roll() - 0.5) * em * 0.16
  return [
    ['M', -a + j(), -b + j()],
    ['L', a + j(), -b + j()],
    ['L', a + j(), b + j()],
    ['L', -a + j(), b + j()],
    ['Z'],
  ]
}
