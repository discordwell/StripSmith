import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cbzFile, copyFile, openCopy, pdfFile, save, stripFiles } from '../output.ts'
import type { Paper } from '../render/pdf.ts'
import { addComic, getApp, say, useApp } from '../store/app.ts'
import { useFaces } from './faces.tsx'
import { Sheet } from './Sheet.tsx'

const papers: { id: Paper; name: string }[] = [
  { id: 'a4', name: 'A4' },
  { id: 'letter', name: 'Letter' },
]
/** What was chosen last, for as long as the page is open. */
const last: { paper: Paper | null; sketch: boolean } = { paper: null, sketch: true }
const usual = (): Paper => last.paper ?? (/-(US|CA|MX|PH|CL|CO)$/i.test(navigator.language) ? 'letter' : 'a4')

export function Print(): ReactNode {
  const comic = useApp((a) => a.comic)
  const faces = useFaces()
  const [paper, setPaper] = useState<Paper>(usual)
  const [busy, setBusy] = useState('')
  const [sketch, setSketch] = useState(last.sketch)
  useEffect(() => {
    last.paper = paper
    last.sketch = sketch
  }, [paper, sketch])
  const input = useRef<HTMLInputElement>(null)
  const bare = comic.pages.flatMap((p) => p.panels).filter((p) => !p.picture).length
  const sheets = Math.max(1, Math.ceil(comic.pages.length / 4))
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] })

  const make = async (name: string, work: () => Promise<void>): Promise<void> => {
    setBusy(name)
    try {
      await work()
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) say(e instanceof Error ? e.message : 'This did not work.', true)
    } finally {
      setBusy('')
    }
  }
  const button = (name: string, label: string, work: () => Promise<void>, main = false): ReactNode => (
    <button className={main ? 'main' : ''} disabled={busy !== ''} onClick={() => void make(name, work)}>
      {busy === name ? 'One moment…' : label}
    </button>
  )
  const back = comic.pages.length % 4 === 0 ? comic.pages[comic.pages.length - 1]! : null

  return (
    <main className="print">
      <section className="booklet">
        <div className="folded" aria-hidden="true">
          {back && <Sheet comic={comic} page={back} className="sheet back" pencil={sketch} />}
          <Sheet comic={comic} page={comic.pages[0]!} className="sheet front" pencil={sketch} />
        </div>
        <div>
          <h1>A booklet to hold</h1>
          <ol>
            <li>
              Print {sheets === 1 ? 'one sheet' : `${sheets} sheets`} on both sides. In the printer window choose <b>flip on short edge</b>.
            </li>
            <li>Fold the stack in the middle. Only then are the pages in order.</li>
            <li>Staple the fold.</li>
          </ol>
          <div className="pick" role="group" aria-label="Paper">
            {papers.map((p) => (
              <button key={p.id} aria-pressed={paper === p.id} onClick={() => setPaper(p.id)}>
                {p.name}
              </button>
            ))}
          </div>
          {comic.pages.length % 4 !== 0 && (
            <p className="tip">
              {comic.pages.length === 1 ? 'One page' : `${comic.pages.length} pages`}: {sheets * 4 - comic.pages.length === 1 ? 'one side stays' : `${sheets * 4 - comic.pages.length} sides stay`} white. {sheets * 4} pages would fill the {sheets === 1 ? 'sheet' : 'sheets'}.
            </p>
          )}
          {bare > 0 && (
            <div className="pick" role="group" aria-label="Panels without a picture">
              <button aria-pressed={sketch} onClick={() => setSketch(true)}>
                Empty panels with a blue sketch
              </button>
              <button aria-pressed={!sketch} onClick={() => setSketch(false)}>
                White
              </button>
            </div>
          )}
          <div className="buttons">{button('booklet', 'Save the booklet', async () => save(await pdfFile(comic, faces, 'booklet', paper, sketch)), true)}</div>
          {bare > 0 && <p className="tip">{bare === 1 ? 'One panel has' : `${bare} panels have`} no picture yet. {sketch ? 'Draw over the blue lines by hand.' : 'Draw in them by hand.'}</p>}
        </div>
      </section>
      <section>
        <h2>Large pages</h2>
        <p>One page on each sheet.</p>
        {button('pages', 'Save the pages', async () => save(await pdfFile(comic, faces, 'pages', paper, sketch)))}
      </section>
      <section>
        <h2>For the phone</h2>
        <p>A strip to scroll, with large letters.</p>
        <div className="buttons">
          {canShare && button('share', 'Send the strip', async () => navigator.share({ files: await stripFiles(comic, faces), title: comic.title }))}
          {button('strip', 'Save the strip', async () => save(await pdfFile(comic, faces, 'strip', paper, false)))}
        </div>
      </section>
      <section>
        <h2>For comic readers</h2>
        <p>A CBZ file for reading programs and tablets.</p>
        {button('cbz', 'Save as CBZ', async () => save(await cbzFile(comic, faces)))}
      </section>
      <section>
        <h2>To go on elsewhere</h2>
        <p>A copy that can be changed on another device.</p>
        <div className="buttons">
          {button('copy', 'Save a copy', async () => save(await copyFile(comic)))}
          <button onClick={() => input.current?.click()}>Open a copy</button>
          <input
            ref={input}
            type="file"
            hidden
            accept=".stripsmith,application/zip"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void make('open', async () => {
                const copy = await openCopy(file)
                const taken = getApp().shelf.some((s) => s.title === copy.title) || getApp().comic.title === copy.title
                await addComic(taken ? { ...copy, title: `${copy.title} (copy)` } : copy, 'read')
              })
            }}
          />
        </div>
      </section>
    </main>
  )
}
