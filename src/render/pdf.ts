import type { Path } from '../comic/geometry.ts'
import type { Mark } from './marks.ts'
import type { Drawn } from './page.ts'

/** A picture ready for a PDF: JPEG bytes, and for a cut-out its transparency as one byte per pixel. */
export type PdfPicture = { jpeg: Uint8Array; width: number; height: number; alpha?: Uint8Array }

/** One side of paper, in points, with pages laid on it. */
export type Sheet = { width: number; height: number; pages: { drawn: Drawn; x: number; y: number; scale: number }[] }

const n = (v: number): string => String(Math.round(v * 1000) / 1000)

const pathOps = (p: Path): string =>
  p
    .map((c) => {
      switch (c[0]) {
        case 'M':
          return `${n(c[1])} ${n(c[2])} m`
        case 'L':
          return `${n(c[1])} ${n(c[2])} l`
        case 'C':
          return `${c.slice(1).map((v) => n(Number(v))).join(' ')} c`
        case 'Z':
          return 'h'
      }
    })
    .join('\n')

const rgb = (hex: string): string => [1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ')

const ops = (marks: Mark[], names: Map<string, string>): string =>
  marks
    .map((m): string => {
      switch (m.kind) {
        case 'group':
          return ops(m.marks, names)
        case 'picture': {
          const name = names.get(m.picture.id)
          if (!name) return ''
          const { x, y, w, h } = m.box
          const clip = m.clip ? `${pathOps(m.clip)}\nW n\n` : ''
          return `q\n${clip}${n(w)} 0 0 ${n(-h)} ${n(x)} ${n(y + h)} cm\n/${name} Do\nQ`
        }
        case 'path': {
          const d = pathOps(m.path)
          const fill = m.fill ? `${rgb(m.fill)} rg\n${d}\nf\n` : ''
          const dash = m.dash ? `[${m.dash.map(n).join(' ')}] 0 d` : '[] 0 d'
          return fill + (m.stroke ? `${rgb(m.stroke)} RG\n${n(m.width ?? 1)} w\n${dash}\n${d}\nS\n` : '')
        }
      }
    })
    .join('\n')

const deflate = async (data: Uint8Array): Promise<Uint8Array> => {
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

const picturesIn = (marks: Mark[]): string[] =>
  marks.flatMap((m) => (m.kind === 'group' ? picturesIn(m.marks) : m.kind === 'picture' ? [m.picture.id] : []))

/** PDF strings outside plain ASCII are written as UTF-16. */
const text = (s: string): string =>
  `<FEFF${[...s].flatMap((ch) => Array.from({ length: ch.length }, (_, i) => ch.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase())).join('')}>`

/**
 * Writes the sheets as a PDF. Lettering, balloons and frames stay lines, so they print sharp at any size;
 * JPEG pictures go in as they are.
 */
export const toPdf = async (sheets: Sheet[], pictures: Map<string, PdfPicture>, title: string, author: string): Promise<Blob> => {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let size = 0
  const put = (data: string | Uint8Array): void => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data
    parts.push(bytes)
    size += bytes.length
  }
  const object = (id: number, dict: string, stream?: Uint8Array): void => {
    offsets[id] = size
    put(`${id} 0 obj\n`)
    if (stream) {
      put(`<< ${dict} /Length ${stream.length} >>\nstream\n`)
      put(stream)
      put('\nendstream')
    } else put(`<< ${dict} >>`)
    put('\nendobj\n')
  }

  put('%PDF-1.7\n')
  put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))
  let next = 4
  const refs = new Map<string, string>()
  const names = new Map<string, string>()
  const used = new Set(sheets.flatMap((s) => s.pages.flatMap((p) => picturesIn(p.drawn.marks))))
  for (const id of used) {
    const p = pictures.get(id)
    if (!p) continue
    const name = `P${names.size}`
    const at = next++
    let mask = ''
    if (p.alpha) {
      const m = next++
      object(m, `/Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode`, await deflate(p.alpha))
      mask = ` /SMask ${m} 0 R`
    }
    object(at, `/Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode${mask}`, p.jpeg)
    names.set(id, name)
    refs.set(id, `/${name} ${at} 0 R`)
  }

  const kids: number[] = []
  for (const s of sheets) {
    const content = s.pages
      .map(({ drawn, x, y, scale }) => {
        const body = ops(drawn.marks, names)
        // Page units run down from the top left, PDF units up from the bottom left.
        return `q\n${n(scale)} 0 0 ${n(-scale)} ${n(x)} ${n(s.height - y)} cm\n0 0 ${n(drawn.width)} ${n(drawn.height + 3)} re\nW n\n1 J 1 j\n${body}\nQ`
      })
      .join('\n')
    const c = next++
    object(c, '/Filter /FlateDecode', await deflate(enc.encode(content)))
    const page = next++
    const mine = [...new Set(s.pages.flatMap((p) => picturesIn(p.drawn.marks)))].flatMap((id) => refs.get(id) ?? [])
    object(page, `/Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(s.width)} ${n(s.height)}] /Contents ${c} 0 R /Resources << /XObject << ${mine.join(' ')} >> >>`)
    kids.push(page)
  }
  object(1, '/Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true /PrintScaling /None >>')
  object(2, `/Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}]`)
  object(3, `/Title ${text(title)} /Author ${text(author)} /Producer (StripSmith)`)
  const start = size
  put(`xref\n0 ${next}\n0000000000 65535 f \n${Array.from({ length: next - 1 }, (_, i) => `${String(offsets[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}`)
  put(`trailer\n<< /Size ${next} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  return new Blob(parts as BlobPart[], { type: 'application/pdf' })
}

export type Paper = 'a4' | 'letter'
const SHEET: Record<Paper, { w: number; h: number }> = { a4: { w: 595.28, h: 841.89 }, letter: { w: 612, h: 792 } }
/** Most home printers leave out 4 to 5 mm at each edge. */
const EDGE = 15

const into = (d: Drawn, x: number, w: number, h: number): Sheet['pages'][number] => {
  const scale = Math.min((w - 2 * EDGE) / d.width, (h - 2 * EDGE) / d.height)
  return { drawn: d, scale, x: x + (w - d.width * scale) / 2, y: (h - d.height * scale) / 2 }
}

/** The strip for a phone: pages as wide as a screen and as long as they have to be. `counts` = pieces on each comic page. */
export const stripSheets = (pieces: Drawn[], counts: number[]): Sheet[] => {
  const scale = 0.39
  let at = 0
  return counts.map((count) => {
    const mine = pieces.slice(at, (at += count))
    let y = 0
    const pages = mine.map((drawn) => {
      const placed = { drawn, x: 0, y, scale }
      y += drawn.height * scale
      return placed
    })
    return { width: mine[0]!.width * scale, height: y, pages }
  })
}

/** One comic page on each sheet. */
export const plainSheets = (pages: Drawn[], paper: Paper): Sheet[] => {
  const { w, h } = SHEET[paper]
  return pages.map((d) => ({ width: w, height: h, pages: [into(d, 0, w, h)] }))
}

/**
 * Two comic pages side by side on landscape sheets, in the order that makes a booklet when the stack is
 * printed on both sides, folded in the middle and stapled. A missing page is left white: first inside the cover, then at the end.
 */
export const bookletOrder = (count: number): [number | null, number | null][] => {
  const total = Math.max(4, Math.ceil(count / 4) * 4)
  const list: (number | null)[] = Array.from({ length: count }, (_, i) => i)
  if (list.length < total && count > 1) list.splice(1, 0, null)
  while (list.length < total) list.push(null)
  return Array.from({ length: total / 2 }, (_, side) => {
    const [low, high] = [list[side]!, list[total - 1 - side]!]
    return side % 2 === 0 ? [high, low] : [low, high]
  })
}

export const bookletSheets = (pages: Drawn[], paper: Paper): Sheet[] => {
  const { w: h, h: w } = SHEET[paper]
  return bookletOrder(pages.length).map(([left, right]) => ({
    width: w,
    height: h,
    pages: [
      ...(left === null ? [] : [into(pages[left]!, 0, w / 2, h)]),
      ...(right === null ? [] : [into(pages[right]!, w / 2, w / 2, h)]),
    ],
  }))
}
