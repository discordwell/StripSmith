import type { Script } from '../comic/build.ts'
import { isBag, list } from './http.ts'

const str = (v: unknown): string => (typeof v === 'string' ? v : '')
const oneOf = <T extends string>(v: unknown, all: readonly T[], or: T): T => all.find((a) => a === v) ?? or

/** Reads the script that a model has written. The schema promises the shape; this makes sure of it. */
export const readScript = (v: unknown): Script => {
  if (!isBag(v)) throw new Error('The script could not be read.')
  return {
    title: str(v['title']),
    people: list(v['people']).map((p) => ({ name: str(p['name']), looks: str(p['looks']) })),
    pages: list(v['pages']).map((p) => ({
      lively: p['lively'] === true,
      panels: list(p['panels']).map((q) => ({
        scene: str(q['scene']),
        shot: oneOf(q['shot'], ['wide', 'middle', 'close'] as const, 'middle'),
        size: oneOf(q['size'], ['small', 'normal', 'big'] as const, 'normal'),
        people: Array.isArray(q['people']) ? q['people'].filter((n) => typeof n === 'string') : [],
        words: list(q['words']).map((w) => ({ kind: oneOf(w['kind'], ['speech', 'thought', 'shout', 'whisper', 'caption', 'sound'] as const, 'speech'), who: str(w['who']), text: str(w['text']) })),
      })),
    })),
  }
}
