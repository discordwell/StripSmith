import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { changePanel, changeWords, moveGutter, removeWords, swapPanels, type Pins } from '../comic/edit.ts'
import { clamp, distance, pt, type Pt } from '../comic/geometry.ts'
import { gutters, type Gutter } from '../comic/grid.ts'
import type { Comic, Page } from '../comic/types.ts'
import { PENCIL, type Drawn, type PanelPlace } from '../render/page.ts'
import { change, choose, getApp, redo, say, turnTo, undo, useApp, type Chosen } from '../store/app.ts'
import { Arrow, Plus } from './icons.tsx'
import { Inspector } from './Inspector.tsx'
import { Marks } from './Marks.tsx'
import { Sheet, useDrawn, usePictures } from './Sheet.tsx'
import { addPage } from '../comic/edit.ts'

/** Where every balloon of a panel stands on the page now. */
export const pinsOf = (at: PanelPlace): Pins =>
  new Map(at.placed.map((p) => [p.words.id, { at: { x: (p.at.x - at.box.x) / at.box.w, y: (p.at.y - at.box.y) / at.box.h }, lines: p.block.lines.length }]))

type Drag =
  | { kind: 'words'; id: string; panel: PanelPlace; from: Pt; at: Pt; pins: Pins }
  | { kind: 'tip'; id: string; panel: PanelPlace; pins: Pins }
  | { kind: 'picture'; panel: PanelPlace; from: Pt; view: { x: number; y: number; zoom: number } }
  | { kind: 'gutter'; gutter: Gutter; last: Pt; pins: Pins }

const isTyping = (e: KeyboardEvent): boolean => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement

const pathOf = (q: Pt[]): string => `M${q.map((p) => `${p.x} ${p.y}`).join('L')}Z`

function Stage({ comic, page, swapping, onSwapped }: { comic: Comic; page: Page; swapping: string | null; onSwapped: () => void }): ReactNode {
  const drawn: Drawn = useDrawn(comic, page, true)
  const chosen = useApp((a) => a.chosen)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const moved = useRef(false)
  /** What a finger has touched. It is chosen when the finger leaves without having moved. */
  const tapped = useRef<Chosen | null>(null)
  /** True while a finger drags something: then the page must not scroll and no click follows. */
  const held = useRef(false)
  const gesture = useRef(0)
  const blue = useRef<SVGGElement>(null)

  // On a phone the settings cover the lower half. What is chosen moves up to where it can be seen.
  useEffect(() => {
    const ring = blue.current?.querySelector('.ring')
    if (!ring || !matchMedia('(max-width: 760px)').matches) return
    const box = ring.getBoundingClientRect()
    const settings = document.querySelector('.inspector')?.getBoundingClientRect().top ?? innerHeight / 2
    const [top, bottom] = [70, settings - 14]
    if (box.top >= top && box.bottom <= bottom) return
    const off = box.height > bottom - top ? box.top - top : box.top < top ? box.top - top : box.bottom - bottom
    scrollBy({ top: off, behavior: 'smooth' })
  }, [chosen])

  const spot = (e: PointerEvent): Pt => {
    const m = svg.current!.getScreenCTM()!.inverse()
    return pt(e.clientX * m.a + m.e, e.clientY * m.d + m.f)
  }
  const placeOf = (panelId: string): PanelPlace | undefined => drawn.panels.find((p) => p.panel.id === panelId)

  // On a phone the settings would open under the finger and take the rest of the tap, and they would
  // open with every scroll that begins on a panel. So a finger chooses only when it is lifted.
  useEffect(() => {
    const el = svg.current
    if (!el) return
    const start = (e: TouchEvent): void => {
      const at = e.target instanceof Element ? e.target : null
      const group = at?.closest('[data-of]')
      const id = group?.getAttribute('data-id')
      const picked = chosen.kind === 'panel' && chosen.id === id && page.panels.some((p) => p.id === id && p.picture)
      held.current = e.touches.length === 1 && (at?.closest('[data-handle]') != null || group?.getAttribute('data-of') === 'words' || picked)
      // Only this keeps the browser from scrolling: inside an svg it does not look at touch-action.
      if (held.current) e.preventDefault()
    }
    el.addEventListener('touchstart', start, { passive: false })
    return () => el.removeEventListener('touchstart', start)
  })

  const down = (e: PointerEvent<SVGSVGElement>): void => {
    if (e.button !== 0 || !(e.target instanceof Element)) return
    const touched = (what: Chosen): void => {
      if (e.pointerType === 'touch') tapped.current = what
      else choose(what)
    }
    const at = spot(e)
    moved.current = false
    tapped.current = null
    gesture.current++
    const handle = e.target.closest('[data-handle]')
    if (handle?.getAttribute('data-handle') === 'tip' && chosen.kind === 'words') {
      const panel = placeOf(chosen.panel)
      if (panel) drag.current = { kind: 'tip', id: chosen.id, panel, pins: pinsOf(panel) }
    } else if (handle?.getAttribute('data-handle') === 'gutter') {
      const g = gutters(page.grid)[Number(handle.getAttribute('data-id'))]
      if (g) drag.current = { kind: 'gutter', gutter: g, last: at, pins: new Map(drawn.panels.flatMap((p) => [...pinsOf(p)])) }
    } else {
      const group = e.target.closest('[data-of]')
      const id = group?.getAttribute('data-id') ?? ''
      if (swapping) {
        const target = group?.getAttribute('data-of') === 'words' ? drawn.panels.find((p) => p.panel.words.some((w) => w.id === id))?.panel.id : id
        if (target && target !== swapping) change(swapPanels(swapping, target))
        onSwapped()
        return
      }
      if (group?.getAttribute('data-of') === 'words') {
        const panel = drawn.panels.find((p) => p.panel.words.some((w) => w.id === id))
        const placed = panel?.placed.find((p) => p.words.id === id)
        if (panel && placed) {
          touched({ kind: 'words', id, panel: panel.panel.id })
          drag.current = { kind: 'words', id, panel, from: at, at: placed.at, pins: pinsOf(panel) }
        }
      } else if (group) {
        const panel = placeOf(id)
        // The first touch picks the panel. Then its picture can be pushed about.
        if (chosen.kind === 'panel' && chosen.id === id && panel?.pictureBox) {
          const b = panel.pictureBox
          const view = { x: (panel.box.x + panel.box.w / 2 - b.x) / b.w, y: (panel.box.y + panel.box.h / 2 - b.y) / b.h, zoom: panel.panel.view?.zoom ?? 1 }
          drag.current = { kind: 'picture', panel, from: at, view }
        } else touched({ kind: 'panel', id })
      } else touched({ kind: 'nothing' })
    }
    if (drag.current) svg.current!.setPointerCapture(e.pointerId)
  }

  /** Choosing with the keyboard: the same as a click, without a drag. */
  const pick = (of: 'words' | 'panel', id: string): void => {
    const panel = of === 'panel' ? id : drawn.panels.find((p) => p.panel.words.some((w) => w.id === id))?.panel.id
    if (!panel) return
    if (swapping) {
      if (panel !== swapping) change(swapPanels(swapping, panel))
      onSwapped()
    } else choose(of === 'panel' ? { kind: 'panel', id } : { kind: 'words', id, panel })
  }
  const names = useMemo(
    () => new Map(page.panels.flatMap((p, i) => [[p.id, `Panel ${i + 1}: ${p.scene}`] as const, ...p.words.map((w) => [w.id, w.text.replaceAll('*', '')] as const)])),
    [page],
  )

  const move = (e: PointerEvent<SVGSVGElement>): void => {
    const d = drag.current
    if (!d) return
    const at = spot(e)
    const key = `drag${gesture.current}`
    const start = d.kind === 'gutter' ? d.last : d.kind === 'tip' ? null : d.from
    if (!moved.current && start && distance(at, start) < 4) return
    moved.current = true
    switch (d.kind) {
      case 'words': {
        const { box } = d.panel
        const to = pt(clamp(d.at.x + at.x - d.from.x, 10, drawn.width - 10), clamp(d.at.y + at.y - d.from.y, 10, drawn.height - 10))
        change(changeWords(d.panel.panel.id, d.id, { at: { x: (to.x - box.x) / box.w, y: (to.y - box.y) / box.h }, hand: true }, d.pins), key)
        break
      }
      case 'tip': {
        const { box } = d.panel
        change(changeWords(d.panel.panel.id, d.id, { tip: { x: (at.x - box.x) / box.w, y: (at.y - box.y) / box.h } }, d.pins), key)
        break
      }
      case 'picture': {
        const b = d.panel.pictureBox!
        const { box } = d.panel
        const [hw, hh] = [box.w / 2 / b.w, box.h / 2 / b.h]
        change(changePanel(d.panel.panel.id, { view: { x: clamp(d.view.x - (at.x - d.from.x) / b.w, hw, 1 - hw), y: clamp(d.view.y - (at.y - d.from.y) / b.h, hh, 1 - hh), zoom: d.view.zoom } }), key)
        break
      }
      case 'gutter': {
        const by = (d.gutter.down ? at.y - d.last.y : at.x - d.last.x) / d.gutter.length
        drag.current = { ...d, last: at }
        change(moveGutter(page.id, d.gutter.path, d.gutter.index, by, d.pins), key)
      }
    }
  }
  const up = (): void => {
    drag.current = null
    if (!held.current) return
    if (tapped.current && !moved.current) choose(tapped.current)
    tapped.current = null
  }
  const click = (): void => {
    if (tapped.current) choose(tapped.current)
    tapped.current = null
  }
  const cancel = (): void => {
    drag.current = null
    tapped.current = null
  }

  // A chosen balloon also obeys the keys: arrows push it, Delete takes it away.
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if (chosen.kind !== 'words' || isTyping(e)) return
      const at = placeOf(chosen.panel)
      const placed = at?.placed.find((p) => p.words.id === chosen.id)
      if (!at || !placed) return
      const step = e.shiftKey ? 30 : 6
      const [dx, dy]: readonly [number, number] = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, [number, number]>)[e.key] ?? [0, 0]
      if (dx !== 0 || dy !== 0) {
        const to = { x: (placed.at.x + dx - at.box.x) / at.box.w, y: (placed.at.y + dy - at.box.y) / at.box.h }
        change(changeWords(chosen.panel, chosen.id, { at: to, hand: true }, pinsOf(at)), `push${chosen.id}`)
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && placed.words.kind !== 'title') {
        change(removeWords(chosen.panel, chosen.id, pinsOf(at)))
        choose({ kind: 'panel', id: chosen.panel })
      } else return
      e.preventDefault()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const panel = chosen.kind === 'panel' ? placeOf(chosen.id) : chosen.kind === 'words' ? placeOf(chosen.panel) : undefined
  const words = chosen.kind === 'words' ? panel?.placed.find((p) => p.words.id === chosen.id) : undefined
  return (
    <svg
      ref={svg}
      className={`sheet stage ${swapping ? 'swapping' : ''}`}
      viewBox={`0 0 ${drawn.width} ${drawn.height}`}
      role="group"
      aria-label={`Page ${comic.pages.indexOf(page) + 1}`}
      onKeyDown={(e) => {
        const group = (e.key === 'Enter' || e.key === ' ') && e.target instanceof Element ? e.target.closest('[data-of]') : null
        const id = group?.getAttribute('data-id')
        if (!group || !id) return
        e.preventDefault()
        pick(group.getAttribute('data-of') === 'words' ? 'words' : 'panel', id)
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onClick={click}
      onPointerCancel={cancel}
    >
      <Marks marks={drawn.marks} version={usePictures()} names={names} />
      <g className="blue" ref={blue}>
        {chosen.kind === 'nothing' &&
          gutters(page.grid).map((g, i) => (
            <line key={i} data-handle="gutter" data-id={i} className={g.down ? 'gutter down' : 'gutter'} x1={g.from.x} y1={g.from.y} x2={g.to.x} y2={g.to.y} />
          ))}
        {chosen.kind === 'panel' && panel && <path className="ring" d={pathOf(panel.quad)} stroke={PENCIL} />}
        {words && (
          <>
            <rect
              className="ring thin"
              stroke={PENCIL}
              x={words.at.x - words.body.a - 9}
              y={words.at.y - words.body.b - 9}
              width={words.body.a * 2 + 18}
              height={words.body.b * 2 + 18}
              rx="6"
            />
            {words.tip && words.joins === null && <circle data-handle="tip" className="knob" cx={words.tip.x} cy={words.tip.y} r="13" />}
          </>
        )}
      </g>
    </svg>
  )
}

const Rail = ({ comic, page }: { comic: Comic; page: number }): ReactNode => (
  <nav className="rail" aria-label="Pages">
    {comic.pages.map((p, i) => (
      <button key={p.id} aria-current={i === page ? 'page' : undefined} onClick={() => turnTo(i)} aria-label={`Page ${i + 1}`}>
        <Sheet comic={comic} page={p} className="thumb" pencil />
        <span>{i + 1}</span>
      </button>
    ))}
    <button
      className="add"
      onClick={() => {
        change(addPage(comic.pages[comic.pages.length - 1]!.id))
        turnTo(comic.pages.length)
      }}
    >
      <Plus />
      <span>Page</span>
    </button>
  </nav>
)

export function Editor(): ReactNode {
  const comic = useApp((a) => a.comic)
  const at = useApp((a) => a.page)
  const [swapping, setSwapping] = useState<string | null>(null)
  const page = comic.pages[at] ?? comic.pages[0]!

  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      const typing = isTyping(e)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (e.key === 'Escape') {
        setSwapping(null)
        choose({ kind: 'nothing' })
      } else if (!typing && e.key === 'PageDown') turnTo(getApp().page + 1)
      else if (!typing && e.key === 'PageUp') turnTo(getApp().page - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  return (
    <main className="editor">
      <Rail comic={comic} page={at} />
      <section className="desk">
        {swapping && <p className="hint">Now touch the other panel.</p>}
        <Stage
          comic={comic}
          page={page}
          swapping={swapping}
          onSwapped={() => {
            setSwapping(null)
            say('Swapped.')
          }}
        />
        <div className="turning">
          <button className="round" onClick={() => turnTo(at - 1)} disabled={at === 0} aria-label="Page before">
            <Arrow back />
          </button>
          <span>
            {at + 1} of {comic.pages.length}
          </span>
          <button className="round" onClick={() => turnTo(at + 1)} disabled={at === comic.pages.length - 1} aria-label="Next page">
            <Arrow />
          </button>
        </div>
      </section>
      <Inspector comic={comic} page={page} onSwap={setSwapping} swapping={swapping !== null} />
    </main>
  )
}
