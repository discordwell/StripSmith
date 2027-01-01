import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { go, openComic, openFromShelf, redo, removeComic, SAMPLE_ID, sample, undo, useApp, type Place } from '../store/app.ts'
import { DrawBar, KeyDialog } from './Draw.tsx'
import { Editor } from './Editor.tsx'
import { FacesReady } from './faces.tsx'
import { Redo, Undo } from './icons.tsx'
import { Print } from './Print.tsx'
import { Reader } from './Reader.tsx'
import { Start } from './Start.tsx'

const PLACES: { id: Place; name: string }[] = [
  { id: 'read', name: 'Read' },
  { id: 'edit', name: 'Change' },
  { id: 'print', name: 'Print' },
]

function Shelf(): ReactNode {
  const comic = useApp((a) => a.comic)
  const shelf = useApp((a) => a.shelf)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: Event): void => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    addEventListener('pointerdown', away)
    addEventListener('keydown', away)
    return () => {
      removeEventListener('pointerdown', away)
      removeEventListener('keydown', away)
    }
  }, [open])
  const changedSample = shelf.some((s) => s.id === SAMPLE_ID)
  return (
    <div className="shelf" ref={box}>
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="title">
        <span>{comic.title}</span>
      </button>
      {open && (
        <ul>
          {shelf.map((s) => (
            <li key={s.id}>
              <button
                onClick={() => {
                  setOpen(false)
                  void openFromShelf(s.id)
                }}
              >
                {s.title}
              </button>
              <button
                className="quiet"
                onClick={() => {
                  const question = s.id === SAMPLE_ID ? 'Put the sample back as it was?' : `Delete "${s.title}" from this device?`
                  if (confirm(question)) void removeComic(s.id)
                }}
              >
                {s.id === SAMPLE_ID ? 'Put back' : 'Delete'}
              </button>
            </li>
          ))}
          {!changedSample && (
            <li>
              <button
                onClick={() => {
                  setOpen(false)
                  void openComic(sample())
                }}
              >
                {sample().title} (sample)
              </button>
            </li>
          )}
          <li>
            <button
              className="strong"
              onClick={() => {
                setOpen(false)
                go('new')
              }}
            >
              New comic
            </button>
          </li>
        </ul>
      )}
    </div>
  )
}

export function App(): ReactNode {
  const place = useApp((a) => a.place)
  const note = useApp((a) => a.note)
  const canUndo = useApp((a) => a.past.length > 0)
  const canRedo = useApp((a) => a.future.length > 0)
  const saving = useApp((a) => a.saving)
  useEffect(() => {
    scrollTo(0, 0)
  }, [place])
  return (
    <>
      <header className="top">
        <button className="mark" onClick={() => go('read')} aria-label="StripSmith">
          StripSmith
        </button>
        <Shelf />
        <nav aria-label="Main">
          {PLACES.map((p) => (
            <button key={p.id} aria-current={place === p.id ? 'page' : undefined} onClick={() => go(p.id)}>
              {p.name}
            </button>
          ))}
        </nav>
        <span className="tools">
          {place === 'edit' && (
            <>
              <button className="square" disabled={!canUndo} onClick={undo} aria-label="Undo">
                <Undo />
              </button>
              <button className="square" disabled={!canRedo} onClick={redo} aria-label="Redo">
                <Redo />
              </button>
              <span className={`saving ${saving}`} role="status">
                {saving === 'failed' ? 'Not saved' : saving === 'saving' ? 'Saving' : canUndo ? 'Saved' : ''}
              </span>
            </>
          )}
          <button className="new" aria-current={place === 'new' ? 'page' : undefined} onClick={() => go('new')}>
            New<span> comic</span>
          </button>
        </span>
      </header>
      <Suspense fallback={<main className="waiting" />}>
        <FacesReady>
          {place === 'read' && <Reader />}
          {place === 'edit' && (
            <>
              <DrawBar />
              <Editor />
            </>
          )}
          {place === 'print' && <Print />}
          {place === 'new' && <Start />}
        </FacesReady>
      </Suspense>
      <KeyDialog />
      {note && (
        <p className={`note ${note.bad ? 'bad' : ''}`} role={note.bad ? 'alert' : 'status'}>
          {note.text}
        </p>
      )}
    </>
  )
}
