import type { Figure } from '../comic/types.ts'
import { asReference, ask, findWay, fromBase64, isBag, list, shapeOf, toBase64, type Bag } from './http.ts'
import { figuresFrom } from './find.ts'
import { findPrompt, findSchema } from './prompts.ts'
import { Trouble, type Schema, type Studio } from './types.ts'

// Names, fields and prices: aistudio.google.com/docs, read on 2027-01-01.
const PICTURES = 'gemini-nano-banana-3'
const TEXT = 'gemini-helium'

const refusal = (status: number, error: Bag): Trouble => {
  const code = String(error['code'] ?? '')
  const said = String(error['message'] ?? '')
  if (status === 401 || code === 'authentication') return new Trouble('key', 'Google does not know this key.')
  if (status === 403) return new Trouble('key', 'Google has blocked this key.')
  if (status === 402 || code === 'payment_required') return new Trouble('credit', 'The Google account has no credit left. Add some there, then try again.')
  if (code === 'failed_precondition') return new Trouble('credit', 'Google wants a way to pay first. Set up billing for this key.')
  if (code === 'quota_exceeded') return new Trouble('credit', 'Google gives no more pictures today.')
  if (/^(image_(safety|prohibited_content|recitation|other)|safety|prohibited_content|content_blocked|no_image)$/.test(code)) return new Trouble('refused', 'Google will not draw this. Change what one sees, and try again.')
  if (status === 429 || status === 503) return new Trouble('busy', 'Google is busy.')
  if (/api key not valid/i.test(said)) return new Trouble('key', 'Google does not know this key.')
  return new Trouble('other', said === '' ? `Google answered with error ${status}.` : `Google: ${said}`)
}

const SHAPES = ['1:4', '9:16', '2:3', '3:4', '4:5', '1:1', '5:4', '4:3', '3:2', '16:9', '21:9', '4:1']
const ratio = (s: string): number => Number(s.split(':')[0]) / Number(s.split(':')[1])
/** The nearest shape on offer. */
export const aspectFor = (shape: number): string =>
  SHAPES.reduce((best, s) => (Math.abs(Math.log(ratio(s) / shape)) < Math.abs(Math.log(ratio(best) / shape)) ? s : best))

export const google = (key: string): Studio => {
  const headers = { 'x-goog-api-key': key, 'Content-Type': 'application/json' }
  let base: Promise<string> | null = null
  const way = (): Promise<string> =>
    (base ??= findWay('https://generativelanguage.googleapis.com', '/via/google', (b) => ask(`${b}/v1beta/models?pageSize=1`, { headers: { 'x-goog-api-key': key } }, refusal)).catch((e: unknown) => {
      base = null
      throw e
    }))

  const interact = async (request: Bag, signal?: AbortSignal): Promise<Bag[]> => {
    const answer = await ask(
      `${await way()}/v1beta/interactions`,
      { method: 'POST', headers, body: JSON.stringify({ ...request, store: false }), ...(signal ? { signal } : {}) },
      refusal,
    )
    return list(answer['steps']).filter((s) => s['type'] === 'model_output').flatMap((s) => list(s['content']))
  }
  const image = async (blob: Blob): Promise<Bag> => ({ type: 'image', mime_type: 'image/jpeg', data: await toBase64(await asReference(blob)) })

  const write = async (input: unknown, schema: Schema, signal?: AbortSignal): Promise<unknown> => {
    const parts = await interact({ model: TEXT, input, response_format: { type: 'text', mime_type: 'application/json', schema } }, signal)
    const said = parts.filter((p) => p['type'] === 'text').map((p) => String(p['text'] ?? '')).join('')
    if (said === '') throw new Trouble('other', 'Google sent an empty answer.')
    return JSON.parse(said)
  }

  return {
    id: 'google',
    name: 'Google',
    prices: { picture: 0.0504, reference: 0.002, look: 0.004, script: 0.05 },
    check: async () => void (await way()),
    draw: async ({ prompt, references, shape }, signal) => {
      const input = [{ type: 'text', text: prompt }, ...(await Promise.all(references.slice(0, 14).map(image)))]
      const parts = await interact({ model: PICTURES, input, response_format: { type: 'image', aspect_ratio: aspectFor(shape), image_size: '2K', mime_type: 'image/jpeg', delivery: 'inline' } }, signal)
      const picture = parts.filter((p) => p['type'] === 'image').pop()
      if (!picture || typeof picture['data'] !== 'string') throw new Trouble('refused', 'Google sent no picture. Change what one sees, and try again.')
      return fromBase64(picture['data'], typeof picture['mime_type'] === 'string' ? picture['mime_type'] : 'image/jpeg')
    },
    write,
    find: async (picture, people, signal): Promise<Figure[]> => {
      const small = await asReference(picture)
      const prompt = findPrompt(people, 'box_2d', '[ymin, xmin, ymax, xmax], normalised to 0 to 1000')
      const found = await write([{ type: 'text', text: prompt }, await image(small)], findSchema('box_2d'), signal)
      return isBag(found) ? figuresFrom(found, 'box_2d', { top: 0, left: 1, bottom: 2, right: 3 }, people, await shapeOf(small)) : []
    },
  }
}
