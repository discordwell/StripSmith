import { deflateSync } from 'node:zlib'
import type { Page, Route } from '@playwright/test'

/**
 * Stands in for OpenAI and Google. It answers as their documentation said on 2027-01-01, and it refuses
 * what the documentation does not allow, so that a wrong request fails here and not at a person's cost.
 */
export type Asked = { company: 'openai' | 'google'; kind: 'models' | 'picture' | 'script' | 'find'; prompt: string; references: number; size: string }

export type Mood = {
  /** Answers a picture in another way than with a picture. Counted from 1. */
  picture?: (nth: number, prompt: string) => { status: number; error: object; headers?: Record<string, string> } | null
  models?: { status: number; error: object } | null
  script?: object
  /** Milliseconds for each picture. */
  slow?: number
}

type Bag = { [key: string]: unknown }

// A PNG in one colour, without any library.
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (b: Buffer): number => (b.reduce((c, v) => crcTable[(c ^ v) & 255]! ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0
const chunk = (type: string, data: Buffer): Buffer => {
  const head = Buffer.alloc(4)
  head.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const tail = Buffer.alloc(4)
  tail.writeUInt32BE(crc(body))
  return Buffer.concat([head, body, tail])
}
export const png = (w: number, h: number, hue: number): Buffer => {
  const colour = [90 + ((hue * 53) % 140), 90 + ((hue * 97) % 140), 90 + ((hue * 31) % 140)]
  const row = Buffer.from([0, ...Array.from({ length: w }, () => colour).flat()])
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: h }, () => row)))), chunk('IEND', Buffer.alloc(0))])
}

export const SCRIPT = {
  title: 'The Fox and the Kettle',
  people: [
    { name: 'Nell', looks: 'About eight, red plaits, green pinafore, bare feet.' },
    { name: 'The fox', looks: 'A thin old fox with one white ear and a blue scarf.' },
  ],
  pages: [
    {
      lively: false,
      panels: [
        { scene: 'A small house in the snow at dusk.', shot: 'wide', size: 'big', people: [], words: [{ kind: 'caption', who: '', text: 'It had snowed for nine days.' }] },
        { scene: 'Nell opens the door. The fox sits on the step.', shot: 'middle', size: 'normal', people: ['The fox', 'Nell'], words: [{ kind: 'speech', who: 'The fox', text: 'Is that *your* kettle I hear?' }, { kind: 'speech', who: 'Nell', text: 'It might be.' }] },
        { scene: 'The kettle on the stove, steaming.', shot: 'close', size: 'normal', people: [], words: [{ kind: 'sound', who: '', text: 'Wheee' }] },
      ],
    },
    {
      lively: true,
      panels: [
        { scene: 'The fox runs off with the kettle.', shot: 'wide', size: 'normal', people: ['The fox'], words: [] },
        { scene: 'Nell runs after it through the snow.', shot: 'middle', size: 'normal', people: ['Nell'], words: [{ kind: 'shout', who: 'Nell', text: 'Come back!' }] },
        { scene: 'The fox looks back over its shoulder.', shot: 'close', size: 'big', people: ['The fox'], words: [{ kind: 'thought', who: 'The fox', text: 'She is quick.' }] },
      ],
    },
  ],
}

const need = (ok: boolean, what: string): void => {
  if (!ok) throw new Error(what)
}
const only = (b: Bag, fields: string[], where: string): void => {
  for (const k of Object.keys(b)) need(fields.includes(k), `Unknown parameter: '${k}' in ${where}.`)
}
/** Strict schemas: every object closed, every field required. */
const strict = (s: unknown): void => {
  const b = s as Bag
  if (b['type'] === 'object') {
    need(b['additionalProperties'] === false, 'additionalProperties must be false')
    const props = b['properties'] as Bag
    need(JSON.stringify(Object.keys(props)) === JSON.stringify(b['required']), 'every field must be required')
    Object.values(props).forEach(strict)
  } else if (b['type'] === 'array') strict(b['items'])
}

export const standIn = async (page: Page, mood: Mood = {}): Promise<Asked[]> => {
  const asked: Asked[] = []
  let pictures = 0
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
  const send = (route: Route, status: number, body: object, headers: Record<string, string> = {}): Promise<void> =>
    route.fulfill({ status, headers: { ...cors, ...headers, 'access-control-expose-headers': '*' }, contentType: 'application/json', body: JSON.stringify(body) })
  const script = mood.script ?? SCRIPT
  const answerText = (prompt: string, company: 'openai' | 'google'): string => {
    if (!prompt.includes('Find the head')) return JSON.stringify(script)
    const names = [...prompt.matchAll(/^- ([^:]+):/gm)].map((m) => m[1]!)
    return JSON.stringify({
      found: names.map((name, i) => {
        const [l, t, r, b] = [150 + i * 400, 400, 350 + i * 400, 640]
        return company === 'openai' ? { name, box: [l, t, r, b] } : { name, box_2d: [t, l, b, r] }
      }),
    })
  }

  await page.route('https://api.openai.com/**', async (route) => {
    const r = route.request()
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const path = new URL(r.url()).pathname
    try {
      need(/^Bearer sk-\S+$/.test(r.headers()['authorization'] ?? ''), 'no key')
      if (path === '/v1/models') {
        asked.push({ company: 'openai', kind: 'models', prompt: '', references: 0, size: '' })
        return mood.models ? send(route, mood.models.status, { error: mood.models.error }) : send(route, 200, { object: 'list', data: [{ id: 'gpt-image-2.6-sunburst', object: 'model' }] })
      }
      const b = r.postDataJSON() as Bag
      if (path === '/v1/images/generations' || path === '/v1/images/edits') {
        const edits = path.endsWith('edits')
        only(b, ['model', 'prompt', 'size', 'quality', 'output_format', 'output_compression', ...(edits ? ['images'] : [])], path)
        need(/^gpt-image-2\.6-(sunburst|flare)$/.test(String(b['model'])), 'model')
        need(['low', 'medium', 'high', 'xhigh', 'max', 'auto'].includes(String(b['quality'])), 'quality')
        const prompt = String(b['prompt'])
        need(prompt.length > 0 && prompt.length <= 32000, 'prompt')
        const [w, h] = String(b['size']).split('x').map(Number) as [number, number]
        need(w % 16 === 0 && h % 16 === 0 && Math.max(w, h) <= 3840 && Math.max(w / h, h / w) <= 3 && w * h >= 655360 && w * h <= 8294400, `size ${String(b['size'])}`)
        const images = (b['images'] ?? []) as Bag[]
        if (edits) need(images.length >= 1 && images.length <= 16 && images.every((i) => /^data:image\/(png|jpeg|webp);base64,/.test(String(i['image_url']))), 'images')
        asked.push({ company: 'openai', kind: 'picture', prompt, references: images.length, size: String(b['size']) })
        const other = mood.picture?.(++pictures, prompt)
        if (mood.slow) await new Promise((ok) => setTimeout(ok, mood.slow))
        if (other) return send(route, other.status, { error: other.error }, other.headers)
        return send(route, 200, { created: 0, data: [{ b64_json: png(w / 4, h / 4, asked.length).toString('base64') }], output_format: 'png', size: b['size'], usage: { input_tokens: 0, output_tokens: 0, total_tokens: 0 } })
      }
      if (path === '/v1/responses') {
        only(b, ['model', 'input', 'text'], path)
        const format = (b['text'] as Bag)['format'] as Bag
        need(format['type'] === 'json_schema' && format['strict'] === true && typeof format['name'] === 'string', 'format')
        strict(format['schema'])
        const content = ((b['input'] as Bag[])[0]!['content'] as Bag[]) ?? []
        for (const c of content) need(c['type'] === 'input_text' || (c['type'] === 'input_image' && ['low', 'high', 'original', 'auto'].includes(String(c['detail']))), 'content')
        const prompt = String(content.find((c) => c['type'] === 'input_text')?.['text'])
        asked.push({ company: 'openai', kind: prompt.includes('Find the head') ? 'find' : 'script', prompt, references: content.length - 1, size: '' })
        return send(route, 200, { id: 'resp_1', status: 'completed', output: [{ type: 'reasoning', summary: [] }, { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: answerText(prompt, 'openai'), annotations: [] }] }] })
      }
      return send(route, 404, { error: { message: `Invalid URL (${path})` } })
    } catch (e) {
      return send(route, 400, { error: { type: 'invalid_request_error', code: null, message: String(e) } })
    }
  })

  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    const r = route.request()
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const path = new URL(r.url()).pathname
    try {
      need((r.headers()['x-goog-api-key'] ?? '') !== '', 'no key')
      if (path === '/v1beta/models') {
        asked.push({ company: 'google', kind: 'models', prompt: '', references: 0, size: '' })
        return mood.models ? send(route, mood.models.status, { error: mood.models.error }) : send(route, 200, { models: [] })
      }
      need(path === '/v1beta/interactions', `path ${path}`)
      const b = r.postDataJSON() as Bag
      only(b, ['model', 'input', 'response_format', 'store'], path)
      const input = (typeof b['input'] === 'string' ? [{ type: 'text', text: b['input'] }] : b['input']) as Bag[]
      for (const i of input) need(i['type'] === 'text' || (i['type'] === 'image' && !String(i['data']).startsWith('data:') && /^image\//.test(String(i['mime_type']))), 'input')
      const prompt = String(input.find((i) => i['type'] === 'text')?.['text'])
      const references = input.filter((i) => i['type'] === 'image').length
      const format = b['response_format'] as Bag
      const answer = (content: object[]): object => ({ id: 'v1_x', object: 'interaction', status: 'completed', steps: [{ type: 'thought', content: [{ type: 'text', text: 'hm' }] }, { type: 'model_output', content }] })
      if (format['type'] === 'image') {
        only(format, ['type', 'aspect_ratio', 'image_size', 'mime_type', 'delivery'], 'response_format')
        need(b['model'] === 'gemini-nano-banana-3', 'model')
        need(references <= 14, 'references')
        need(['1:1', '1:4', '1:8', '2:3', '3:2', '3:4', '4:1', '4:3', '4:5', '5:4', '8:1', '9:16', '16:9', '21:9'].includes(String(format['aspect_ratio'])), 'aspect_ratio')
        need(['1K', '2K', '4K', '8K'].includes(String(format['image_size'])), 'image_size')
        asked.push({ company: 'google', kind: 'picture', prompt, references, size: String(format['aspect_ratio']) })
        const other = mood.picture?.(++pictures, prompt)
        if (mood.slow) await new Promise((ok) => setTimeout(ok, mood.slow))
        if (other) return send(route, other.status, { error: other.error }, other.headers)
        const [w, h] = String(format['aspect_ratio']).split(':').map(Number) as [number, number]
        return send(route, 200, answer([{ type: 'image', data: png(Math.round(500 * Math.sqrt(w / h)), Math.round(500 * Math.sqrt(h / w)), asked.length).toString('base64'), mime_type: 'image/png' }]))
      }
      need(b['model'] === 'gemini-helium' && format['mime_type'] === 'application/json', 'text model')
      strict(format['schema'])
      asked.push({ company: 'google', kind: prompt.includes('Find the head') ? 'find' : 'script', prompt, references, size: '' })
      return send(route, 200, answer([{ type: 'text', text: answerText(prompt, 'google') }]))
    } catch (e) {
      return send(route, 400, { error: { code: 'invalid_request', message: String(e) } })
    }
  })
  return asked
}
