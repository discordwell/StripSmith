import { dress, measure, type Faces, type Run, type Voice } from './font.ts'

export type Token = { run: Run; spaceAfter: boolean }
export type Line = { runs: { run: Run; x: number }[]; width: number }
/** Lines of text in ems, each centred (or set left) around x = 0. */
export type Block = { lines: Line[]; width: number; height: number; leading: number }

const SPACE = 0.27

const VOWEL = /[aeiouyäöüàáâãåæèéêëìíîïòóôõøùúûýąęóαεηιουωάέήίόύώаеёиоуыэюя]/i

/** Cuts a word that has no room in front of a syllable near its middle. */
const halves = (word: string): [string, string] => {
  const half = word.length / 2
  let best = Math.round(half)
  let least = Infinity
  for (let i = 3; i <= word.length - 3; i++) {
    const opens = !VOWEL.test(word[i]!) && VOWEL.test(word[i + 1] ?? '')
    const d = Math.abs(i - half) + (opens ? 0 : 6)
    if (/\p{L}/u.test(word[i - 1]!) && /\p{L}/u.test(word[i]!) && d < least) {
      least = d
      best = i
    }
  }
  return [`${word.slice(0, best)}-`, word.slice(best)]
}

/** Splits the text at spaces, keeps the *loud* parts, and measures each word. */
export const tokens = (faces: Faces, text: string, voice: Voice, capitals: boolean, room = Infinity): Token[] => {
  const out: Token[] = []
  const put = (w: string, v: Voice, spaceAfter: boolean): void => {
    const run = measure(faces, dress(w, v, capitals), v)
    if (run.width <= room || w.length < 9) {
      out.push({ run, spaceAfter })
      return
    }
    const [a, b] = halves(w)
    // The cut counts as a place where a line may end.
    put(a, v, true)
    put(b, v, spaceAfter)
  }
  text
    .replace(/\s+/g, ' ')
    .trim()
    .split('*')
    .forEach((part, i) => {
      const v: Voice = voice === 'talk' && i % 2 === 1 ? 'loud' : voice
      const words = part.split(' ')
      words.forEach((w, k) => {
        if (w !== '') put(w, v, k < words.length - 1)
        else if (k === 0 && out.length > 0) out[out.length - 1] = { ...out[out.length - 1]!, spaceAfter: true }
      })
    })
  return out
}

const layLine = (ts: Token[]): Line => {
  const runs: Line['runs'] = []
  let x = 0
  ts.forEach((t, i) => {
    runs.push({ run: t.run, x })
    x += t.run.width + (t.spaceAfter && i < ts.length - 1 ? SPACE : 0)
  })
  return { runs, width: x }
}

/** Words that may not be parted from the next one: no space between them. */
const clusters = (ts: Token[]): Token[][] => {
  const out: Token[][] = []
  let open: Token[] = []
  for (const t of ts) {
    open.push(t)
    if (t.spaceAfter) {
      out.push(open)
      open = []
    }
  }
  if (open.length > 0) out.push(open)
  return out
}

/**
 * Breaks the text into exactly `count` lines: first as narrow as it can be, then as even as it can be.
 * `round` lets the middle lines be longer than the outer ones, as a letterer does for a balloon.
 */
const breakInto = (cs: Token[][], count: number, round: boolean): Token[][] => {
  const n = cs.length
  const share = Array.from({ length: count }, (_, i) => (round && count > 1 ? Math.sqrt(1 - (((i + 0.5) / count - 0.5) * 1.5) ** 2) : 1))
  const widths = cs.map((_, from) => cs.map((_, to) => (to < from ? 0 : layLine(cs.slice(from, to + 1).flat()).width)))

  /** Best cuts for a cost per line, added up by `join`. */
  const solve = (cost: (width: number, share: number) => number, join: (a: number, b: number) => number): { total: number; cuts: number[][] } => {
    let need = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? 0 : Infinity))
    const cuts = share.map((s) => {
      const next = Array.from({ length: n + 1 }, () => Infinity)
      const cut = Array.from({ length: n + 1 }, () => 0)
      for (let to = 1; to <= n; to++) {
        for (let from = 0; from < to; from++) {
          const c = join(need[from]!, cost(widths[from]![to - 1]!, s))
          if (c < next[to]!) {
            next[to] = c
            cut[to] = from
          }
        }
      }
      need = next
      return cut
    })
    return { total: need[n]!, cuts }
  }

  const narrowest = solve((w, s) => w / s, Math.max).total
  const limit = narrowest * 1.06
  const { cuts } = solve((w, s) => (w / s > limit ? Infinity : (1 - w / (s * limit)) ** 2), (a, b) => a + b)
  const lines: Token[][] = []
  let to = n
  for (let k = count - 1; k >= 0; k--) {
    const from = cuts[k]![to]!
    lines.unshift(cs.slice(from, to).flat())
    to = from
  }
  return lines
}

/** All sensible ways to break the text, from one line to many. */
export const blocks = (ts: Token[], round: boolean, leading: number, maxLines = 12): Block[] => {
  const cs = clusters(ts)
  const out: Block[] = []
  for (let n = 1; n <= Math.min(cs.length, maxLines); n++) {
    const lines = breakInto(cs, n, round).map(layLine)
    out.push({ lines, width: Math.max(...lines.map((l) => l.width)), height: n * leading, leading })
  }
  return out
}
