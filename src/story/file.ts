import { strFromU8, unzipSync } from 'fflate'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

/** The text of a Word file: one line per paragraph. */
const fromWord = (bytes: Uint8Array): string => {
  const xml = unzipSync(bytes, { filter: (f) => f.name === 'word/document.xml' })['word/document.xml']
  if (!xml) throw new Error('There is no text in this file.')
  return strFromU8(xml)
    .replace(/<w:(tab|br)\b[^>]*>/g, ' ')
    .replace(/<\/w:p>/g, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x?[\da-f]+|\w+);/gi, (all, e: string) => (e.startsWith('#x') ? String.fromCodePoint(parseInt(e.slice(2), 16)) : e.startsWith('#') ? String.fromCodePoint(Number(e.slice(1))) : (ENTITIES[e] ?? all)))
}

export const readStory = async (file: File): Promise<string> => {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let text: string
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    try {
      text = fromWord(bytes)
    } catch {
      throw new Error('This file cannot be read. Save it as text or as a Word file (.docx).')
    }
  } else {
    if (bytes.subarray(0, 2000).includes(0)) throw new Error('This file cannot be read. Save it as text or as a Word file (.docx).')
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      // Older Windows programs.
      text = new TextDecoder('windows-1252').decode(bytes)
    }
  }
  const story = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  if (story === '') throw new Error('There is no text in this file.')
  return story
}
