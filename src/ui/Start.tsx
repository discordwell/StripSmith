import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from 'react'
import { buildComic, type Script } from '../comic/build.ts'
import { LOOKS } from '../comic/looks.ts'
import { addComic, choose, say, turnTo } from '../store/app.ts'
import { useStudio } from '../studio/key.ts'
import { SCRIPT_SCHEMA, scriptPrompt } from '../studio/prompts.ts'
import { readScript } from '../studio/script.ts'
import { readStory } from '../story/file.ts'
import { pagesFor, splitStory } from '../story/split.ts'
import { askForKey, dollars, guess } from './Draw.tsx'
import { Minus, Plus } from './icons.tsx'
import { Sheet } from './Sheet.tsx'

const DRAFT = 'stripsmith.draft'
const draft = (text?: string): string => {
  try {
    if (text !== undefined) localStorage.setItem(DRAFT, text)
    return localStorage.getItem(DRAFT) ?? ''
  } catch {
    return ''
  }
}

/** From a story to pages with sketches. Nothing is drawn here yet. */
export function Start(): ReactNode {
  const studio = useStudio()
  const [story, setStory] = useState(draft)
  const [by, setBy] = useState('')
  const [look, setLook] = useState(LOOKS[0]!.id)
  const [pages, setPages] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const stop = useRef<AbortController | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const count = pages ?? pagesFor(story)
  const ready = story.trim().length > 20
  // Without a model the pages are ready in an instant, so they are shown while the story is still being written.
  const written = useDeferredValue(story)
  const preview = useMemo(() => {
    if (studio || written.trim().length <= 20) return null
    const script = splitStory(written, count)
    return script.pages.length === 0 ? null : buildComic(script, written, look, by)
  }, [studio, written, count, look, by])

  const take = (text: string): void => {
    setStory(text)
    setPages(null)
    draft(text)
  }
  const open = async (file: File | undefined): Promise<void> => {
    if (!file) return
    try {
      take(await readStory(file))
    } catch (e) {
      say(e instanceof Error ? e.message : 'This file cannot be read.', true)
    }
  }
  const finish = async (script: Script, spent = 0): Promise<void> => {
    if (script.pages.length === 0) throw new Error('No pages came out of this story.')
    const comic = buildComic(script, story, look, by)
    await addComic(spent > 0 ? { ...comic, spent } : comic, 'edit')
    draft('')
    // With a key the people are drawn next. Without one the first page is what there is to see.
    if (studio && script.people.length > 0) choose({ kind: 'people' })
    else turnTo(1)
  }
  const plain = async (): Promise<void> => {
    try {
      await finish(splitStory(story, count))
    } catch (e) {
      say(e instanceof Error ? e.message : 'This did not work.', true)
    }
  }
  const byModel = async (): Promise<void> => {
    if (!studio) return askForKey(true)
    setBusy(true)
    stop.current = new AbortController()
    try {
      await finish(readScript(await studio.write(scriptPrompt(story, count), SCRIPT_SCHEMA, stop.current.signal)), studio.prices.script)
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) say(e instanceof Error ? e.message : 'This did not work.', true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main
      className={`start ${over ? 'over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        void open(e.dataTransfer.files[0])
      }}
    >
      <section className="story">
        <header>
          <h1>Your story</h1>
          <button onClick={() => input.current?.click()}>Open a file</button>
          <input ref={input} type="file" hidden accept=".txt,.md,.docx,text/plain" onChange={(e) => void open(e.target.files?.[0])} />
        </header>
        <textarea aria-label="Your story" placeholder="Write or paste it here. One or two pages of text make a good comic." value={story} onChange={(e) => take(e.target.value)} disabled={busy} />
      </section>
      <section className="choices">
        {studio ? (
          <>
            <h2>Look</h2>
            <div className="looks" role="group" aria-label="Look">
              {LOOKS.map((l) => (
                <button key={l.id} aria-pressed={look === l.id} onClick={() => setLook(l.id)}>
                  <img src={`${import.meta.env.BASE_URL}looks/${l.id}.jpg`} alt="" />
                  {l.name}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2>What you get</h2>
            <div className="preview" aria-label="Your pages">
              {preview ? preview.pages.map((p) => <Sheet key={p.id} comic={preview} page={p} pencil />) : <p>Your pages appear here while you write.</p>}
            </div>
          </>
        )}
        <div className="steps" role="group" aria-label="Pages">
          <h2>Pages</h2>
          <button className="square" onClick={() => setPages(Math.max(1, count - 1))} aria-label="Fewer pages">
            <Minus />
          </button>
          <output>{count}</output>
          <button className="square" onClick={() => setPages(Math.min(30, count + 1))} aria-label="More pages">
            <Plus />
          </button>
          <span>and a cover</span>
        </div>
        <label>
          By
          <input value={by} onChange={(e) => setBy(e.target.value)} placeholder="Who wrote it" autoComplete="off" />
        </label>
        {busy ? (
          <p className="buttons">
            <span className="working">Reading the story. This takes a minute.</span>
            <button onClick={() => stop.current?.abort()}>Stop</button>
          </p>
        ) : (
          <div className="ways">
            <button className="main" disabled={!ready} onClick={() => void (studio ? byModel() : plain())}>
              {studio ? `Make the pages, about ${dollars(studio.prices.script)}` : 'Make the pages'}
            </button>
            {studio ? (
              <button disabled={!ready} onClick={() => void plain()}>
                Without {studio.name}, free
              </button>
            ) : (
              <button onClick={() => askForKey(true)}>Have the pictures drawn, for a few dollars</button>
            )}
            <p className="tip">
              {studio ? `${studio.name} turns the story into scenes. The pictures come later, page by page if you like. All of them: about ${dollars(guess(studio, count))}.` : 'Free: you draw in the panels by hand or put in photos.'}
            </p>
          </div>
        )}
      </section>
    </main>
  )
}
