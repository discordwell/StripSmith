import type { Figure } from '../comic/types.ts'
import { list, type Bag } from './http.ts'

/** Which place in the box holds which side. */
export type Sides = { left: number; top: number; right: number; bottom: number }

/** Takes the answer to findPrompt apart. The sides are counted from 0 to 1000. What makes no sense is left out. */
export const figuresFrom = (answer: Bag, field: string, sides: Sides, people: { id: string; name: string }[], shape: number): Figure[] =>
  list(answer['found']).flatMap((f) => {
    const who = people.find((p) => p.name.toLocaleLowerCase() === String(f['name']).trim().toLocaleLowerCase())
    const box = f[field]
    if (!who || !Array.isArray(box) || box.length !== 4) return []
    const side = (i: number): number => Number(box[i]) / 1000
    const [left, top, right, bottom] = [side(sides.left), side(sides.top), side(sides.right), side(sides.bottom)]
    if (![left, top, right, bottom].every((v) => v >= 0 && v <= 1) || right <= left || bottom <= top) return []
    const width = Math.max(right - left, (bottom - top) / shape)
    return [{ who: who.id, mouth: { x: (left + right) / 2, y: top + (bottom - top) * 0.72 }, head: Math.min(0.45, width / 2) }]
  })
