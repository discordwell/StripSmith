import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { drawStrip } from '../render/strip.ts'
import { getApp, go, SAMPLE_ID, turnTo, useApp } from '../store/app.ts'
import { useFaces } from './faces.tsx'
import { Piece, Sheet, spoken } from './Sheet.tsx'
import { Arrow } from './icons.tsx'

export const useNarrow = (): boolean => {
  const query = '(max-width: 760px)'
  const [narrow, setNarrow] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const f = (): void => setNarrow(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return narrow
}

const Intro = (): ReactNode => (
  <div className="intro">
    <h1>Write a story. Hold a comic.</h1>
    <p>This one is a sample. Read it, change it, print it.</p>
    <p className="buttons">
      <button className="main" onClick={() => go('new')}>
        Make my own comic
      </button>
      <button onClick={() => go('edit')}>Change this one</button>
    </p>
  </div>
)

/** Holds the place of a page until it comes near, so that a phone does not fetch the whole comic at once. */
function Near({ shape, children }: { shape: string; children: ReactNode }): ReactNode {
  const box = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && setNear(true), { rootMargin: '1500px 0px' })
    if (box.current) watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  return (
    <div ref={box} style={{ aspectRatio: shape }}>
      {near && children}
    </div>
  )
}

const Strip = (): ReactNode => {
  const comic = useApp((a) => a.comic)
  const faces = useFaces()
  const pieces = useMemo(() => drawStrip(comic, faces, true), [comic, faces])
  const labels = useMemo(() => comic.pages.flatMap((p) => p.panels.map((q) => spoken(comic, { ...p, panels: [q] }).replace('Panel 1. ', ''))), [comic])
  return (
    <div className="strip">
      {pieces.map((d, i) => (
        <Near key={d.panels[0]!.panel.id} shape={`${d.width} / ${Math.round(d.height)}`}>
          <Piece drawn={d} label={labels[i] ?? ''} />
        </Near>
      ))}
    </div>
  )
}

/** Pages as they lie in the hand: the cover alone on the right, then two by two. */
const spreads = (count: number, cover: boolean): [number | null, number | null][] => {
  const all: (number | null)[] = [...(cover ? [null] : []), ...Array.from({ length: count }, (_, i) => i)]
  if (all.length % 2 === 1) all.push(null)
  return Array.from({ length: all.length / 2 }, (_, i) => [all[2 * i]!, all[2 * i + 1]!])
}

const Spread = (): ReactNode => {
  const comic = useApp((a) => a.comic)
  const page = useApp((a) => a.page)
  const list = spreads(comic.pages.length, comic.cover)
  const at = Math.max(0, list.findIndex((s) => s.includes(page)))
  const [left, right] = list[at]!
  const turn = (by: number): void => {
    const next = list[at + by]
    if (next) turnTo(next[0] ?? next[1] ?? 0)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') turn(1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') turn(-1)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const side = (n: number | null, by: number): ReactNode =>
    n === null ? (
      <div className="half empty">{at === 0 && comic.id === SAMPLE_ID && <Intro />}</div>
    ) : (
      <button className="half leaf" onClick={() => turn(by)} aria-label={`Page ${n + 1}. ${by > 0 ? 'Turn over' : 'Turn back'}`}>
        <Sheet comic={comic} page={comic.pages[n]!} pencil />
      </button>
    )
  const shown = [left, right].filter((n) => n !== null).map((n) => n + 1)
  return (
    <div className="reading">
      <div className={`spread ${left !== null && right !== null ? 'double' : ''}`} key={at}>
        {side(left, -1)}
        {side(right, 1)}
      </div>
      <div className="turning">
        <button className="round" onClick={() => turn(-1)} disabled={at === 0} aria-label="Back">
          <Arrow back />
        </button>
        <span>
          {shown.join('–')} of {comic.pages.length}
        </span>
        <button className="round" onClick={() => turn(1)} disabled={at === list.length - 1} aria-label="Next">
          <Arrow />
        </button>
      </div>
    </div>
  )
}

const Column = (): ReactNode => {
  const comic = useApp((a) => a.comic)
  return (
    <div className="column">
      {comic.pages.map((p) => (
        <Near key={p.id} shape="2 / 3">
          <Sheet comic={comic} page={p} pencil />
        </Near>
      ))}
    </div>
  )
}

export function Reader(): ReactNode {
  const narrow = useNarrow()
  const [way, setWay] = useState<'pages' | 'strip' | null>(null)
  const shown = way ?? (narrow ? 'strip' : 'pages')
  const isSample = useApp((a) => a.comic.id === SAMPLE_ID)
  useEffect(() => {
    if (getApp().page > 0 && narrow) turnTo(0)
  }, [narrow])
  return (
    <main className={`reader ${shown}`}>
      {narrow && isSample && <Intro />}
      <div className="pick small ways" role="group" aria-label="How to read">
        <button aria-pressed={shown === 'pages'} onClick={() => setWay('pages')}>
          Pages
        </button>
        <button aria-pressed={shown === 'strip'} onClick={() => setWay('strip')}>
          Strip
        </button>
      </div>
      {shown === 'strip' ? <Strip /> : narrow ? <Column /> : <Spread />}
    </main>
  )
}
