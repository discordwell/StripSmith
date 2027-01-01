import { useSyncExternalStore } from 'react'
import { google } from './google.ts'
import { openai } from './openai.ts'
import type { Studio } from './types.ts'

/** The key stays in this browser: for this visit, or until it is taken out. */
const NAME = 'stripsmith.key'
const stores = (): Storage[] => {
  try {
    return [sessionStorage, localStorage]
  } catch {
    return []
  }
}

/** Keys tell which company they belong to. */
export const studioFor = (key: string): Studio | null => {
  const k = key.trim()
  if (/^sk-ant-/.test(k)) return null
  if (/^sk-[\w-]{16,}$/.test(k)) return openai(k)
  if (/^(AIza|AQ\.)[\w.-]{16,}$/.test(k)) return google(k)
  return null
}

let studio: Studio | null = null
for (const s of stores()) {
  const k = s.getItem(NAME)
  if (k && !studio) studio = studioFor(k)
}
const listeners = new Set<() => void>()
export const getStudio = (): Studio | null => studio
export const useStudio = (): Studio | null =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => studio,
  )

export const keepKey = (key: string, next: Studio, stay: boolean): void => {
  forgetKey()
  studio = next
  const [visit, always] = stores()
  ;(stay ? always : visit)?.setItem(NAME, key.trim())
  for (const f of listeners) f()
}

export const forgetKey = (): void => {
  studio = null
  for (const s of stores()) s.removeItem(NAME)
  for (const f of listeners) f()
}
