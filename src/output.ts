import { strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import { picturesOf, readComic } from './comic/read.ts'
import { newId, type Comic, type Picture } from './comic/types.ts'
import type { Faces } from './lettering/font.ts'
import { toBlob, toCanvas, type Images } from './render/canvas.ts'
import type { Mark } from './render/marks.ts'
import { drawPage, type Drawn } from './render/page.ts'
import { bookletSheets, plainSheets, stripSheets, toPdf, type Paper, type PdfPicture } from './render/pdf.ts'
import { drawStrip } from './render/strip.ts'
import { keepPicture, pictureBlob } from './store/pictures.ts'

/** Everything that leaves the program as a file. */

const fileName = (comic: Comic, tail: string): string =>
  `${comic.title.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'comic'}${tail}`

const shown = (marks: Mark[]): Picture[] => marks.flatMap((m) => (m.kind === 'group' ? shown(m.marks) : m.kind === 'picture' ? [m.picture] : []))
const once = (pieces: Drawn[]): Picture[] => [...new Map(pieces.flatMap((d) => shown(d.marks)).map((p) => [p.id, p])).values()]

const bitmaps = async (pictures: Picture[]): Promise<Images> => new Map(await Promise.all(pictures.map(async (p) => [p.id, await createImageBitmap(await pictureBlob(p.id))] as const)))

const forPdf = async (picture: Picture, cutOut: boolean): Promise<PdfPicture> => {
  const blob = await pictureBlob(picture.id)
  if (blob.type === 'image/jpeg' && !cutOut) return { jpeg: new Uint8Array(await blob.arrayBuffer()), width: picture.width, height: picture.height }
  const image = await createImageBitmap(blob)
  const { width, height } = image
  const canvas = new OffscreenCanvas(width, height)
  const c = canvas.getContext('2d')!
  c.drawImage(image, 0, 0)
  const pixels = cutOut ? c.getImageData(0, 0, width, height).data : null
  c.globalCompositeOperation = 'destination-over'
  c.fillStyle = '#fff'
  c.fillRect(0, 0, width, height)
  const jpeg = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.93 })).arrayBuffer())
  return { jpeg, width, height, ...(pixels ? { alpha: Uint8Array.from({ length: width * height }, (_, i) => pixels[i * 4 + 3]!) } : {}) }
}

/** `pencil`: panels without a picture get their blue sketch, to be drawn over by hand. */
export const pdfFile = async (comic: Comic, faces: Faces, kind: 'booklet' | 'pages' | 'strip', paper: Paper, pencil: boolean): Promise<File> => {
  const pages = kind === 'strip' ? drawStrip(comic, faces, pencil) : comic.pages.map((p) => drawPage(comic, p, faces, { onPaper: true, pencil }))
  const fronts = new Set(comic.pages.flatMap((p) => p.panels.flatMap((q) => q.front?.id ?? [])))
  const pictures = new Map(await Promise.all(once(pages).map(async (p) => [p.id, await forPdf(p, fronts.has(p.id))] as const)))
  const sheets = kind === 'booklet' ? bookletSheets(pages, paper) : kind === 'pages' ? plainSheets(pages, paper) : stripSheets(pages, comic.pages.map((p) => p.panels.length))
  const blob = await toPdf(sheets, pictures, comic.title, comic.by)
  return new File([blob], fileName(comic, kind === 'pages' ? '.pdf' : `-${kind}.pdf`), { type: 'application/pdf' })
}

/** Phones refuse canvases above about 16 million points, and chats shrink very long pictures. */
const TALLEST = 4200

/** The strip as pictures 1080 wide, cut only between panels: for sending in a chat. */
export const stripFiles = async (comic: Comic, faces: Faces): Promise<File[]> => {
  const pieces = drawStrip(comic, faces)
  const parts: Drawn[][] = []
  let height = Infinity
  for (const p of pieces) {
    if (height + p.height > TALLEST) {
      parts.push([])
      height = 0
    }
    parts[parts.length - 1]!.push(p)
    height += p.height
  }
  const files: File[] = []
  for (const [i, part] of parts.entries()) {
    const blob = await toBlob(toCanvas(part, 1080, await bitmaps(once(part))), 'image/jpeg', 0.88)
    files.push(new File([blob], fileName(comic, `-${String(i + 1).padStart(2, '0')}.jpg`), { type: 'image/jpeg' }))
  }
  return files
}

export const cbzFile = async (comic: Comic, faces: Faces): Promise<File> => {
  const all: Zippable = {}
  for (const [i, page] of comic.pages.entries()) {
    const drawn = drawPage(comic, page, faces)
    const blob = await toBlob(toCanvas([drawn], 1600, await bitmaps(once([drawn]))), 'image/jpeg', 0.9)
    all[`${String(i + 1).padStart(3, '0')}.jpg`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }]
  }
  return new File([zipSync(all) as BlobPart], fileName(comic, '.cbz'), { type: 'application/vnd.comicbook+zip' })
}

/** The comic with all its pictures, to keep or to open on another device. */
export const copyFile = async (comic: Comic): Promise<File> => {
  const all: Zippable = { 'comic.json': strToU8(JSON.stringify(comic)) }
  for (const p of picturesOf(comic)) {
    const blob = await pictureBlob(p.id).catch(() => null)
    if (blob) all[`pictures/${encodeURIComponent(p.id)}`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }]
  }
  return new File([zipSync(all) as BlobPart], fileName(comic, '.stripsmith'), { type: 'application/zip' })
}

const typeOf = (b: Uint8Array): string => (b[0] === 0x89 ? 'image/png' : b[0] === 0x52 ? 'image/webp' : 'image/jpeg')

/** Opens a copy as a comic of its own. Its pictures get new names, so that nothing on this device is overwritten. */
export const openCopy = async (file: Blob): Promise<Comic> => {
  let files: { [name: string]: Uint8Array }
  try {
    files = unzipSync(new Uint8Array(await file.arrayBuffer()))
  } catch {
    throw new Error('This is not a StripSmith comic.')
  }
  const json = files['comic.json']
  if (!json) throw new Error('This is not a StripSmith comic.')
  const comic = readComic(JSON.parse(new TextDecoder().decode(json)))
  const names = new Map<string, string>()
  for (const [name, bytes] of Object.entries(files)) {
    if (!name.startsWith('pictures/')) continue
    const old = decodeURIComponent(name.slice('pictures/'.length))
    const kept = await keepPicture(new Blob([bytes as BlobPart], { type: typeOf(bytes) }))
    names.set(old, kept.id)
  }
  const renamed = (p: Picture): Picture => ({ ...p, id: names.get(p.id) ?? p.id })
  return {
    ...comic,
    id: newId(),
    changed: Date.now(),
    people: comic.people.map((p) => (p.picture ? { ...p, picture: renamed(p.picture) } : p)),
    pages: comic.pages.map((page) => ({
      ...page,
      panels: page.panels.map((p) => ({
        ...p,
        ...(p.picture ? { picture: renamed(p.picture) } : {}),
        ...(p.front ? { front: renamed(p.front) } : {}),
        ...(p.earlier ? { earlier: p.earlier.map(renamed) } : {}),
      })),
    })),
  }
}

export const save = (file: File): void => {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
