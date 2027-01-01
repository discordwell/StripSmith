// The explicit file: the package has no export map, and bundler, tests and plain node would each pick another build.
import { parse } from 'opentype.js/dist/opentype.mjs'
import type { Font } from 'opentype.js'
import { mapPath, type Cmd, type Path } from '../comic/geometry.ts'

/** The faces that go on the page. All are under the Open Font License (src/fonts). */
export type Faces = {
  talk: Font
  loud: Font
  sound: Font
  /** Cyrillic and Greek, which the first three do not have. */
  other: Font
}

const FILES = {
  talk: 'ComicNeue-Bold.ttf',
  loud: 'ComicNeue-BoldItalic.ttf',
  sound: 'Bangers-Regular.ttf',
  other: 'ComicRelief-Bold.ttf',
} as const

export const loadFaces = async (read: (file: string) => Promise<ArrayBuffer>): Promise<Faces> => {
  const [talk, loud, sound, other] = await Promise.all(
    [FILES.talk, FILES.loud, FILES.sound, FILES.other].map(async (f) => parse(await read(f))),
  )
  return { talk: talk!, loud: loud!, sound: sound!, other: other! }
}

export type Voice = 'talk' | 'loud' | 'sound'

/** `lean`: the stand-in face has no slanted letters of its own, so they are leaned over. */
type Glyph = { font: Font; index: number; x: number; lean: boolean }
/** One word, measured. All numbers are in ems. */
export type Run = { glyphs: Glyph[]; width: number }

/**
 * Comic lettering has two capital I's: the barred one stands alone ("I", "I'm"), the plain one
 * goes inside words. Comic Neue has the barred one only, but its small l is a plain bar of the same height.
 */
const plainBars = (word: string): string =>
  word.replace(/I/g, (i, at: number) => {
    const before = word[at - 1] ?? ''
    const after = word[at + 1] ?? ''
    const letter = /\p{L}/u
    return letter.test(before) || letter.test(after) ? 'l' : i
  })

export const dress = (text: string, voice: Voice, capitals: boolean): string => {
  const tidy = text.replace(/'/g, '’').replace(/(^|[\s([{—-])"/g, '$1“').replace(/"/g, '”').replace(/\.\.\./g, '…')
  // Greek drops its accents in capitals, and only the Greek rules know that.
  const upper = (): string => tidy.toLocaleUpperCase(/\p{Script=Greek}/u.test(tidy) ? 'el' : undefined)
  if (voice === 'sound') return upper()
  return capitals ? plainBars(upper()) : tidy
}

export const measure = (faces: Faces, dressed: string, voice: Voice): Run => {
  const first = faces[voice]
  const glyphs: Glyph[] = []
  let x = 0
  let last: { font: Font; index: number } | null = null
  for (const ch of dressed) {
    const font = first.charToGlyphIndex(ch) > 0 ? first : faces.other.charToGlyphIndex(ch) > 0 ? faces.other : first
    const index = font.charToGlyphIndex(ch)
    const glyph = font.glyphs.get(index)
    if (last && last.font === font) x += font.getKerningValue(font.glyphs.get(last.index), glyph) / font.unitsPerEm
    glyphs.push({ font, index, x, lean: voice !== 'talk' && font === faces.other })
    x += (glyph.advanceWidth ?? 0) / font.unitsPerEm
    last = { font, index }
  }
  return { glyphs, width: x }
}

/** True when no face can draw some letter of the text (Arabic, Chinese and so on). */
export const hasUnknown = (faces: Faces, text: string): boolean =>
  [...text].some((ch) => !/\s/.test(ch) && faces.talk.charToGlyphIndex(ch) === 0 && faces.other.charToGlyphIndex(ch) === 0)

const outlines = new WeakMap<Font, Map<number, Path>>()

/** The outline of one glyph at size 1, y down, baseline at 0. */
const glyphPath = (font: Font, index: number): Path => {
  const cache = outlines.get(font) ?? new Map<number, Path>()
  outlines.set(font, cache)
  const hit = cache.get(index)
  if (hit) return hit
  const SIZE = 1000
  const out: Path = []
  let [px, py] = [0, 0]
  for (const c of font.glyphs.get(index).getPath(0, 0, SIZE).commands) {
    if (c.type === 'Z') {
      out.push(['Z'])
      continue
    }
    const [x, y] = [c.x / SIZE, c.y / SIZE]
    if (c.type === 'Q') {
      const [qx, qy] = [c.x1 / SIZE, c.y1 / SIZE]
      out.push(['C', px + (2 / 3) * (qx - px), py + (2 / 3) * (qy - py), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y])
    } else if (c.type === 'C') out.push(['C', c.x1 / SIZE, c.y1 / SIZE, c.x2 / SIZE, c.y2 / SIZE, x, y])
    else out.push([c.type, x, y])
    ;[px, py] = [x, y]
  }
  cache.set(index, out)
  return out
}

const LEAN = 0.2
const outline = (g: Glyph): Path => (g.lean ? mapPath(glyphPath(g.font, g.index), (x, y) => ({ x: x - y * LEAN, y })) : glyphPath(g.font, g.index))

/** Each glyph of a run as its own outline at size 1. */
export const glyphOutlines = (run: Run): { path: Path; x: number; width: number }[] =>
  run.glyphs.map((g, i) => ({
    path: outline(g),
    x: g.x,
    width: (run.glyphs[i + 1]?.x ?? run.width) - g.x,
  }))

export const runPath = (run: Run, x: number, y: number, em: number): Path => {
  const out: Path = []
  for (const g of run.glyphs) {
    for (const c of outline(g)) {
      const moved = c.slice(1).map((n, i) => (i % 2 === 0 ? x + (g.x + Number(n)) * em : y + Number(n) * em))
      out.push([c[0], ...moved] as Cmd)
    }
  }
  return out
}
