import { gridFor, type Size } from './grid.ts'
import { newId, type Comic, type Page, type Panel, type Person, type Shot, type Words, type WordsKind } from './types.ts'

/** What a story is turned into before anything is drawn: by a language model, or by the reader in story/split.ts. */
export type Script = {
  title: string
  people: { name: string; looks: string }[]
  pages: {
    lively: boolean
    panels: { scene: string; shot: Shot; size: Size; people: string[]; words: { kind: Exclude<WordsKind, 'title'>; who: string; text: string }[] }[]
  }[]
}

const same = (a: string): string => a.trim().toLocaleLowerCase()

/** Makes the comic from its script: people get ids, pages get their cut, and a cover goes in front. */
export const buildComic = (script: Script, story: string, look: string, by: string): Comic => {
  const people = script.people.filter((p) => p.name.trim() !== '').map((p): Person => ({ id: newId(), name: p.name.trim(), looks: p.looks.trim() }))
  const idOf = (name: string): string | undefined => {
    const n = same(name)
    if (n === '') return undefined
    return (people.find((p) => same(p.name) === n) ?? people.find((p) => same(p.name).includes(n) || n.includes(same(p.name))))?.id
  }
  const words = (w: Script['pages'][number]['panels'][number]['words'][number]): Words => {
    const who = w.kind === 'caption' || w.kind === 'sound' ? undefined : idOf(w.who)
    return { id: newId(), kind: w.kind, text: w.text.trim(), ...(who ? { who } : {}) }
  }
  const pages = script.pages
    .filter((p) => p.panels.length > 0)
    .map((p, i): Page => {
      const panels = p.panels.slice(0, 9)
      return {
        id: newId(),
        grid: gridFor(panels.map((q) => q.size), i, p.lively),
        panels: panels.map((q): Panel => ({
          id: newId(),
          scene: q.scene.trim(),
          shot: q.shot,
          people: [...new Set(q.people.flatMap((n) => idOf(n) ?? []))],
          words: q.words.filter((w) => w.text.trim() !== '').map(words),
          ...(panels.length === 1 ? { frame: 'bleed' as const } : {}),
        })),
      }
    })
  const title = script.title.trim() || 'Untitled'
  const first = people.slice(0, 2)
  const cover: Page = {
    id: newId(),
    grid: 'panel',
    panels: [
      {
        id: newId(),
        scene: `The cover of "${title}". ${first.map((p) => p.name).join(' and ')}${first.length > 0 ? ' large in front, ' : ''}the most exciting place of the story behind. The upper third is calm sky or wall.`,
        shot: 'middle',
        people: first.map((p) => p.id),
        words: [{ id: newId(), kind: 'title', text: title }, ...(by.trim() === '' ? [] : [{ id: newId(), kind: 'caption' as const, text: by.trim(), at: { x: 0.5, y: 0.95 }, hand: true }])],
        frame: 'bleed',
      },
    ],
  }
  return { id: newId(), title, by: by.trim(), story, look, capitals: true, cover: true, changed: Date.now(), people, pages: [cover, ...pages] }
}
