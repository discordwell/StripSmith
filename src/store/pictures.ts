import { newId, type Figure, type Picture } from '../comic/types.ts'
import { getOne, putOne, removeOne } from './db.ts'

/** Pictures of the sample are files of the page itself; all others live in the browser's database. */
const SAMPLE = 'sample/'
const isSample = (id: string): boolean => id.startsWith(SAMPLE)

/** Safari does not store files as such in a private window, but it does store bytes. */
const readBack = async (id: string): Promise<Blob | null> => {
  const v = await getOne('pictures', id)
  if (typeof v !== 'object' || v === null || !('bytes' in v) || !(v.bytes instanceof ArrayBuffer)) return null
  return new Blob([v.bytes], { type: 'type' in v ? String(v.type) : 'image/jpeg' })
}

const urls = new Map<string, string>()
/** Kept in memory too, so that a comic goes on working when the browser refuses to store. */
const blobs = new Map<string, Blob>()
const listeners = new Set<() => void>()
let version = 0
const tell = (): void => {
  version++
  for (const f of listeners) f()
}
export const onPictures = (f: () => void): (() => void) => {
  listeners.add(f)
  return () => listeners.delete(f)
}
export const picturesVersion = (): number => version

/** The address of a picture, or undefined as long as it is being read. */
export const pictureUrl = (id: string): string | undefined => (isSample(id) ? import.meta.env.BASE_URL + id : urls.get(id))

const remember = (id: string, blob: Blob): void => {
  blobs.set(id, blob)
  if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob))
}

export const loadPictures = async (ids: string[]): Promise<void> => {
  const missing = [...new Set(ids)].filter((id) => !isSample(id) && !urls.has(id))
  await Promise.all(
    missing.map(async (id) => {
      const blob = await readBack(id)
      if (blob) remember(id, blob)
    }),
  )
  if (missing.length > 0) tell()
}

export const pictureBlob = async (id: string): Promise<Blob> => {
  if (isSample(id)) {
    const r = await fetch(import.meta.env.BASE_URL + id)
    if (!r.ok) throw new Error('A picture of the sample could not be read.')
    return r.blob()
  }
  const blob = blobs.get(id) ?? (await readBack(id))
  if (!blob) throw new Error('A picture is missing on this device.')
  return blob
}

const LONGEST = 2600

/** Puts a new picture away. Photos from a phone are turned upright and brought down to print size. */
export const keepPicture = async (blob: Blob, figures: Figure[] = [], id = newId() + newId()): Promise<Picture> => {
  const image = await createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('This file is not a picture that the browser can read.')
  })
  let [width, height, bytes] = [image.width, image.height, blob]
  const k = Math.min(1, LONGEST / Math.max(width, height))
  if (k < 1 || !/^image\/(jpeg|png|webp)$/.test(blob.type)) {
    ;[width, height] = [Math.round(width * k), Math.round(height * k)]
    const canvas = new OffscreenCanvas(width, height)
    canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
    bytes = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 })
  }
  image.close()
  remember(id, bytes)
  tell()
  // When there is no room the picture still works until the page is closed; the editor says that nothing is saved.
  await bytes.arrayBuffer().then((b) => putOne('pictures', { type: bytes.type, bytes: b }, id)).catch(() => undefined)
  return { id, width, height, figures }
}

export const forgetPictures = async (ids: string[]): Promise<void> => {
  await Promise.all(
    ids.filter((id) => !isSample(id)).map(async (id) => {
      const url = urls.get(id)
      if (url) URL.revokeObjectURL(url)
      urls.delete(id)
      blobs.delete(id)
      await removeOne('pictures', id)
    }),
  )
}
