import { Trouble } from './types.ts'

export type Bag = { [key: string]: unknown }
export const isBag = (v: unknown): v is Bag => typeof v === 'object' && v !== null && !Array.isArray(v)
export const list = (v: unknown): Bag[] => (Array.isArray(v) ? v.filter(isBag) : [])

export const toBase64 = async (blob: Blob): Promise<string> => {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

export const fromBase64 = (data: string, type: string): Blob => new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type })

/** References only have to be recognised. Small ones are quicker to send. */
export const asReference = async (blob: Blob): Promise<Blob> => {
  const image = await createImageBitmap(blob)
  const k = Math.min(1, 1024 / Math.max(image.width, image.height))
  const canvas = new OffscreenCanvas(Math.round(image.width * k), Math.round(image.height * k))
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 })
}

export const shapeOf = async (blob: Blob): Promise<number> => {
  const image = await createImageBitmap(blob)
  const shape = image.width / image.height
  image.close()
  return shape
}

type Refusal = (status: number, error: Bag) => Trouble

/** One request. Every way in which it can fail comes out as a Trouble with a sentence for the person. */
export const ask = async (url: string, init: RequestInit, refusal: Refusal): Promise<Bag> => {
  let r: Response
  try {
    r = await fetch(url, init)
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e
    throw new Trouble('offline', 'The company did not answer. Is this device online?')
  }
  const body: unknown = await r.json().catch(() => null)
  const error = isBag(body) && isBag(body['error']) ? body['error'] : null
  if (!r.ok || error) {
    const t = refusal(r.status, error ?? {})
    const after = Number(r.headers.get('retry-after'))
    throw new Trouble(t.kind, t.message, after > 0 ? Math.min(after, 90) : undefined)
  }
  if (!isBag(body)) throw new Trouble('other', 'The company sent an answer that cannot be read.')
  return body
}

/**
 * Browsers only let a page talk to a company that allows it. `npm start` offers a way through this machine
 * instead (vite.config.ts). A free request finds out once which way works, before any paid one is sent.
 */
export const findWay = async (direct: string, detour: string, probe: (base: string) => Promise<unknown>): Promise<string> => {
  try {
    await probe(direct)
    return direct
  } catch (e) {
    if (!(e instanceof Trouble) || e.kind !== 'offline') throw e
    try {
      await probe(detour)
      return detour
    } catch (f) {
      // A plain web server has no such path and answers with a page of its own.
      throw f instanceof Trouble && (f.kind === 'key' || f.kind === 'credit') ? f : e
    }
  }
}
