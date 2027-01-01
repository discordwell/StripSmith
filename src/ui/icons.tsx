import type { ReactNode } from 'react'
import { toD, type Path } from '../comic/geometry.ts'
import type { Grid, WordsKind } from '../comic/types.ts'
import { MARGIN, PAGE, panelQuads } from '../comic/grid.ts'
import { captionPath, shoutPath, speechPath, tailPath, thoughtPath, trail } from '../lettering/balloons.ts'

export const Arrow = ({ back = false }: { back?: boolean }): ReactNode => (
  <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">
    <path d={back ? 'M15 4 7 12l8 8' : 'm9 4 8 8-8 8'} />
  </svg>
)

const stroke = (d: string): ReactNode => (
  <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">
    <path d={d} />
  </svg>
)
export const Undo = (): ReactNode => stroke('M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3')
export const Redo = (): ReactNode => stroke('m15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12h3')
export const Close = (): ReactNode => stroke('M5 5l14 14M19 5 5 19')
export const Plus = (): ReactNode => stroke('M12 4v16M4 12h16')
export const Minus = (): ReactNode => stroke('M4 12h16')

/** Each kind of balloon as it looks on the page, drawn by the same code. */
const SHAPES: Record<WordsKind, { line: Path[]; dashed?: boolean }> = (() => {
  const body = { a: 12, b: 7.5 }
  const tip = { x: 3, y: 14 }
  return {
    speech: { line: [tailPath(body, tip, 5, 's'), speechPath(body, 'i')] },
    thought: { line: [thoughtPath({ a: 10.5, b: 6.5 }, 4.6, 'i'), ...trail({ a: 10, b: 7 }, { x: 5, y: 14 }, 5)] },
    shout: { line: [shoutPath({ a: 9.5, b: 6 }, 4.5, 'i')] },
    whisper: { line: [speechPath(body, 'i')], dashed: true },
    caption: { line: [captionPath({ a: 12, b: 7 }, 5, 'i')] },
    sound: { line: [] },
    title: { line: [] },
  }
})()

export const KindIcon = ({ kind }: { kind: WordsKind }): ReactNode => (
  <svg viewBox="-16 -11 32 28" className="kind" aria-hidden="true">
    {SHAPES[kind].line.map((p, i) => (
      <path key={`a${i}`} d={toD(p)} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinejoin="round" {...(SHAPES[kind].dashed ? { strokeDasharray: '4 3' } : {})} />
    ))}
    {SHAPES[kind].line.map((p, i) => (
      <path key={`b${i}`} d={toD(p)} fill={kind === 'caption' ? '#ffe9a3' : '#fff'} />
    ))}
    {(kind === 'sound' || kind === 'title') && (
      <text x="0" y="8" textAnchor="middle" fontFamily="Bangers" fontSize="17" fill="currentColor" transform="rotate(-8)">
        POW
      </text>
    )}
  </svg>
)

export const GridIcon = ({ grid }: { grid: Grid }): ReactNode => (
  <svg viewBox={`${MARGIN / 2} ${MARGIN / 2} ${PAGE.w - MARGIN} ${PAGE.h - MARGIN}`} className="gridicon" aria-hidden="true">
    {panelQuads(grid).map((q, i) => (
      <path key={i} d={`M${q.map((p) => `${p.x} ${p.y}`).join('L')}Z`} />
    ))}
  </svg>
)
