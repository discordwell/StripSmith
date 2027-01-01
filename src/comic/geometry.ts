export type Pt = { x: number; y: number }
export type Box = { x: number; y: number; w: number; h: number }
/** Four corners: top left, top right, bottom right, bottom left. */
export type Quad = [Pt, Pt, Pt, Pt]

/** Path commands in page units. Only these four exist, so that every back end stays small. */
export type Cmd =
  | ['M', number, number]
  | ['L', number, number]
  | ['C', number, number, number, number, number, number]
  | ['Z']
export type Path = Cmd[]

export const pt = (x: number, y: number): Pt => ({ x, y })
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t
export const mixPt = (a: Pt, b: Pt, t: number): Pt => pt(mix(a.x, b.x, t), mix(a.y, b.y, t))
export const clamp = (v: number, lo: number, hi: number): number => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)))
export const distance = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y)
export const centre = (b: Box): Pt => pt(b.x + b.w / 2, b.y + b.h / 2)
export const grow = (b: Box, d: number): Box => ({ x: b.x - d, y: b.y - d, w: b.w + 2 * d, h: b.h + 2 * d })

export const overlap = (a: Box, b: Box): number => {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return w > 0 && h > 0 ? w * h : 0
}

export const bounds = (pts: Pt[]): Box => {
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

export const polygon = (pts: Pt[]): Path => [
  ...pts.map((p, i): Cmd => [i === 0 ? 'M' : 'L', p.x, p.y]),
  ['Z'],
]
export const rect = (b: Box): Path =>
  polygon([pt(b.x, b.y), pt(b.x + b.w, b.y), pt(b.x + b.w, b.y + b.h), pt(b.x, b.y + b.h)])

/** A smooth closed curve through the points (Catmull-Rom as cubic curves). */
export const smooth = (pts: Pt[], tension = 1): Path => {
  const n = pts.length
  const at = (i: number): Pt => pts[((i % n) + n) % n]!
  const out: Path = [['M', at(0).x, at(0).y]]
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const k = tension / 6
    out.push(['C', b.x + (c.x - a.x) * k, b.y + (c.y - a.y) * k, c.x - (d.x - b.x) * k, c.y - (d.y - b.y) * k, c.x, c.y])
  }
  out.push(['Z'])
  return out
}

export const mapPath = (p: Path, f: (x: number, y: number) => Pt): Path =>
  p.map((c): Cmd => {
    switch (c[0]) {
      case 'Z':
        return c
      case 'C': {
        const [a, b, d] = [f(c[1], c[2]), f(c[3], c[4]), f(c[5], c[6])]
        return ['C', a.x, a.y, b.x, b.y, d.x, d.y]
      }
      default: {
        const a = f(c[1], c[2])
        return [c[0], a.x, a.y]
      }
    }
  })

const short = (n: number): string => String(Math.round(n * 100) / 100)
export const toD = (p: Path): string => p.map((c) => c[0] + c.slice(1).map((n) => short(Number(n))).join(' ')).join('')

/** The same number for the same text, 0 to 1. Gives each balloon its own small irregularity without ever changing it. */
export const dice = (seed: string): (() => number) => {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}
