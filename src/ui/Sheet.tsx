import { useMemo, useSyncExternalStore, type ReactNode } from 'react'
import type { Comic, Page } from '../comic/types.ts'
import { drawPage, type Drawn } from '../render/page.ts'
import { onPictures, picturesVersion } from '../store/pictures.ts'
import { useFaces } from './faces.tsx'
import { Marks } from './Marks.tsx'

export const usePictures = (): number => useSyncExternalStore(onPictures, picturesVersion)

/** The drawn page. Only what the drawing depends on makes it draw again. */
export const useDrawn = (comic: Comic, page: Page, pencil: boolean): Drawn => {
  const faces = useFaces()
  const { look, capitals } = comic
  return useMemo(() => drawPage({ ...comic, look, capitals }, page, faces, { pencil }), [page, look, capitals, faces, pencil])
}

/** What a screen reader says for a page. */
export const spoken = (comic: Comic, page: Page): string =>
  page.panels
    .map((p, i) => {
      const words = p.words.map((w) => {
        const who = comic.people.find((q) => q.id === w.who)?.name
        return who ? `${who}: ${w.text}` : w.text
      })
      return `Panel ${i + 1}. ${p.scene} ${words.join(' ')}`
    })
    .join(' ')
    .replaceAll('*', '')

export function Piece({ drawn, label, className }: { drawn: Drawn; label: string; className?: string }): ReactNode {
  return (
    <svg className={className ?? 'sheet'} viewBox={`0 0 ${drawn.width} ${Math.round(drawn.height)}`} role="img" aria-label={label}>
      <Marks marks={drawn.marks} version={usePictures()} />
    </svg>
  )
}

export function Sheet({ comic, page, className, pencil = false }: { comic: Comic; page: Page; className?: string; pencil?: boolean }): ReactNode {
  return <Piece drawn={useDrawn(comic, page, pencil)} label={spoken(comic, page)} {...(className ? { className } : {})} />
}
