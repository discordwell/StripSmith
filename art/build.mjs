// Draws the pictures of the sample comic: `npm install && node build.mjs`, or `node build.mjs 5c 7a` for some of them.
// Every scene is a module that returns SVG. The results go to public/sample, and what the program
// has to know about them (size, and where the mouths are) to sample/pictures.json.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'

const here = fileURLToPath(new URL('.', import.meta.url))
const out = here + '../public/sample/'
/** Pixels for the longer side of a picture at most, and for the whole of a small one at least. Good for 300 dpi on a folded A4 sheet. */
const MOST = 2800
const LEAST = 950_000

if (!isMainThread) {
  const { Resvg } = await import('@resvg/resvg-js')
  const { default: sharp } = await import('sharp')
  const id = workerData
  const meta = {}
  const { default: draw } = await import(`./scenes/${id}.mjs`)
  const svg = draw(meta)
  const size = new Resvg(svg)
  const shape = size.width / size.height
  const width = Math.round(Math.min(Math.max(meta.width ?? size.width, Math.sqrt(LEAST * shape)), MOST, MOST * shape))
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng()
  const cut = id.endsWith('-front')
  const file = `${id}.${cut ? 'webp' : 'jpg'}`
  const picture = sharp(png)
  const info = await (cut ? picture.webp({ quality: 86 }) : picture.flatten({ background: '#fff' }).jpeg({ quality: 82, mozjpeg: true })).toFile(out + file)
  const figures = Object.entries(meta.marks ?? {}).map(([who, m]) => ({ who, mouth: { x: m.mouth[0], y: m.mouth[1] }, head: m.head }))
  parentPort.postMessage({ id, picture: { id: `sample/${file}`, width: info.width, height: info.height, figures }, kb: Math.round(info.size / 1024) })
} else {
  await mkdir(out, { recursive: true })
  const list = here + '../sample/pictures.json'
  const known = JSON.parse(await readFile(list, 'utf8').catch(() => '{}'))
  const all = (await readdir(here + 'scenes')).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4))
  const wanted = process.argv.length > 2 ? process.argv.slice(2) : all
  const queue = [...wanted]
  const next = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      const r = await new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: id }).once('message', ok).once('error', no))
      known[id] = r.picture
      console.log(`${id}  ${r.picture.width}x${r.picture.height}  ${r.kb} KB`)
    }
  }
  await Promise.all([next(), next(), next()])
  await writeFile(list, JSON.stringify(Object.fromEntries(Object.entries(known).sort()), null, 1) + '\n')
}
