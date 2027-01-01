import type { Figure } from '../comic/types.ts'
import { asReference, ask, findWay, fromBase64, isBag, list, shapeOf, toBase64, type Bag } from './http.ts'
import { findPrompt, findSchema } from './prompts.ts'
import { figuresFrom } from './find.ts'
import { Trouble, type Schema, type Studio } from './types.ts'

// Names, fields and prices: developers.openai.com/api/docs, read on 2027-01-01.
const PICTURES = 'gpt-image-2.6-sunburst'
const TEXT = 'gpt-6.2-sol'

const refusal = (status: number, error: Bag): Trouble => {
  const code = String(error['code'] ?? '')
  const said = String(error['message'] ?? '')
  if (status === 401) return new Trouble('key', 'OpenAI does not know this key.')
  if (status === 403) return new Trouble('key', 'OpenAI does not let this key draw. The account may have to be verified first.')
  if (/credit_balance_exhausted|limit_exceeded$/.test(code) && code !== 'rate_limit_exceeded') return new Trouble('credit', 'The OpenAI account has no credit left. Add some there, then try again.')
  if (error['type'] === 'insufficient_quota' || code === 'insufficient_quota') return new Trouble('credit', 'The OpenAI account has no credit left. Add some there, then try again.')
  if (status === 429 || status === 503) return new Trouble('busy', 'OpenAI is busy.')
  if (code === 'moderation_blocked') return new Trouble('refused', 'OpenAI will not draw this. Change what one sees, and try again.')
  return new Trouble('other', said === '' ? `OpenAI answered with error ${status}.` : `OpenAI: ${said}`)
}

/** Edges in steps of 16, about one and a half million pixels, never longer than 3 to 1. */
export const sizeFor = (shape: number): string => {
  const s = Math.min(2.9, Math.max(1 / 2.9, shape))
  const edge = (v: number): number => Math.round(v / 16) * 16
  const h = Math.sqrt(1_500_000 / s)
  return `${edge(h * s)}x${edge(h)}`
}

export const openai = (key: string): Studio => {
  const auth = { Authorization: `Bearer ${key}` }
  const json = { ...auth, 'Content-Type': 'application/json' }
  let base: Promise<string> | null = null
  const way = (): Promise<string> =>
    (base ??= findWay('https://api.openai.com', '/via/openai', (b) => ask(`${b}/v1/models`, { headers: auth }, refusal)).catch((e: unknown) => {
      base = null
      throw e
    }))

  const respond = async (content: Bag[], schema: Schema, signal?: AbortSignal): Promise<unknown> => {
    const answer = await ask(
      `${await way()}/v1/responses`,
      {
        method: 'POST',
        headers: json,
        body: JSON.stringify({ model: TEXT, input: [{ role: 'user', content }], text: { format: { type: 'json_schema', name: 'answer', strict: true, schema } } }),
        ...(signal ? { signal } : {}),
      },
      refusal,
    )
    if (answer['status'] === 'incomplete') throw new Trouble('other', 'The story is too long for one go. Try a shorter piece.')
    const parts = list(answer['output']).filter((o) => o['type'] === 'message').flatMap((o) => list(o['content']))
    if (parts.some((p) => p['type'] === 'refusal')) throw new Trouble('refused', 'OpenAI will not work on this story.')
    const said = parts.find((p) => p['type'] === 'output_text')?.['text']
    if (typeof said !== 'string') throw new Trouble('other', 'OpenAI sent an empty answer.')
    return JSON.parse(said)
  }

  return {
    id: 'openai',
    name: 'OpenAI',
    prices: { picture: 0.034, reference: 0.009, look: 0.005, script: 0.06 },
    check: async () => void (await way()),
    draw: async ({ prompt, references, shape }, signal) => {
      const at = await way()
      const request = { model: PICTURES, prompt, size: sizeFor(shape), quality: 'medium', output_format: 'jpeg', output_compression: 92 }
      const answer =
        references.length === 0
          ? await ask(`${at}/v1/images/generations`, { method: 'POST', headers: json, body: JSON.stringify(request), ...(signal ? { signal } : {}) }, refusal)
          : await ask(
              `${at}/v1/images/edits`,
              {
                method: 'POST',
                headers: json,
                body: JSON.stringify({ ...request, images: await Promise.all(references.slice(0, 16).map(async (r) => ({ image_url: `data:image/jpeg;base64,${await toBase64(await asReference(r))}` }))) }),
                ...(signal ? { signal } : {}),
              },
              refusal,
            )
      const data = list(answer['data'])[0]?.['b64_json']
      if (typeof data !== 'string') throw new Trouble('other', 'OpenAI sent no picture.')
      return fromBase64(data, `image/${typeof answer['output_format'] === 'string' ? answer['output_format'] : 'jpeg'}`)
    },
    write: (prompt, schema, signal) => respond([{ type: 'input_text', text: prompt }], schema, signal),
    find: async (picture, people, signal): Promise<Figure[]> => {
      const small = await asReference(picture)
      const [url, shape] = [`data:image/jpeg;base64,${await toBase64(small)}`, await shapeOf(small)]
      const prompt = findPrompt(people, 'box', '[left, top, right, bottom], counted from 0 to 999 across and down the picture')
      const found = await respond([{ type: 'input_text', text: prompt }, { type: 'input_image', image_url: url, detail: 'original' }], findSchema('box'), signal)
      return isBag(found) ? figuresFrom(found, 'box', { left: 0, top: 1, right: 2, bottom: 3 }, people, shape) : []
    },
  }
}
