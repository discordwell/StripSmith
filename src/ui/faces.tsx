import { createContext, use, useContext, type ReactNode } from 'react'
import { loadFaces, type Faces } from '../lettering/font.ts'

const FILES = import.meta.glob<string>('../fonts/*.ttf', { query: '?url', import: 'default', eager: true })

export const faces: Promise<Faces> = loadFaces(async (file) => {
  const r = await fetch(FILES[`../fonts/${file}`] ?? '')
  if (!r.ok) throw new Error(`The lettering (${file}) could not be read.`)
  return r.arrayBuffer()
})

const Context = createContext<Faces | null>(null)

export function FacesReady({ children }: { children: ReactNode }): ReactNode {
  return <Context value={use(faces)}>{children}</Context>
}

export const useFaces = (): Faces => {
  const f = useContext(Context)
  if (!f) throw new Error('useFaces outside FacesReady')
  return f
}
