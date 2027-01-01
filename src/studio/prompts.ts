import { lookOf } from '../comic/looks.ts'
import type { Comic, Panel, Person, Picture, Shot } from '../comic/types.ts'
import type { Schema } from './types.ts'

const SHOT: Record<Shot, string> = {
  wide: 'Wide shot: the place is large, the people are small in it.',
  middle: 'Middle shot: the people from the knees up, the place behind them.',
  close: 'Close-up: head and shoulders.',
}

const plain = (s: string): string => s.replace(/\s+/g, ' ').trim()
const stop = (s: string): string => (/[.!?…]$/.test(s) ? s : `${s}.`)

const NO_WORDS = 'No text, no letters, no speech balloons, no captions, no sound words, no frame line, no white border. The drawing fills the whole picture.'

/** The sheet that fixes what a person looks like. It is made once and handed in with every panel. */
export const personPrompt = (comic: Comic, person: Person): string =>
  [
    `Reference picture of one comic character, ${person.name}.`,
    stop(plain(person.looks)),
    `Way of drawing: ${lookOf(comic.look).prompt}`,
    'The whole figure from head to toe, seen from the front and a little from the side, standing relaxed, friendly neutral face, arms free of the body.',
    'One figure only, in the middle, on a plain light background. Even light.',
    NO_WORDS.replace(' The drawing fills the whole picture.', ''),
  ].join('\n')

/** A panel without a description still has its words, and they tell what the faces do. */
const talking = (panel: Panel, people: Person[]): string => {
  if (people.length === 0) return ''
  const said = panel.words.filter((w) => w.who).map((w) => plain(w.text.replaceAll('*', '')))
  return `${people.map((p) => p.name).join(' and ')}${said.length > 0 ? `. Their faces and gestures fit what is said: ${said.join(' ')}` : ''}`
}

export type PanelPrompt = { prompt: string; references: Picture[] }

/** References are counted, given a role, and every look is said again: that is what the companies advise against drift. */
export const panelPrompt = (comic: Comic, panel: Panel): PanelPrompt => {
  const people = panel.people.flatMap((id) => comic.people.find((p) => p.id === id) ?? [])
  const shown = people.filter((p) => p.picture)
  const all = comic.pages.flatMap((p) => p.panels)
  const before = all[all.findIndex((p) => p.id === panel.id) - 1]
  const references = shown.map((p) => p.picture!)
  const roles = shown.map((p, i) => `Picture ${i + 1} shows ${p.name}.`)
  if (before?.picture) {
    references.push(before.picture)
    roles.push(`Picture ${references.length} is the panel before this one: same way of drawing, same light and colours. Do not copy its composition.`)
  }
  const prompt = [
    `One panel of a comic. Way of drawing: ${lookOf(comic.look).prompt}`,
    ...(roles.length > 0 ? [roles.join(' ')] : []),
    ...(shown.length > 0 ? ['Draw the same characters as in their pictures: same face, same hair, same proportions, same clothes, same colours. Do not redesign them.'] : []),
    ...people.map((p) => `${p.name}: ${stop(plain(p.looks))}`),
    `What one sees: ${stop(plain(panel.scene) || talking(panel, people) || 'The place, without people')}`,
    SHOT[panel.shot],
    ...(people.length > 1 ? [`From left to right: ${people.map((p) => p.name).join(', ')}.`] : []),
    ...(people.length === 0 ? ['No people.'] : people.length === comic.people.length ? [] : ['Nobody else is in the picture.']),
    ...(panel.words.some((w) => w.kind !== 'sound') ? ['Keep the upper third calm and free of faces. Words are put there later.'] : []),
    NO_WORDS,
  ].join('\n')
  return { prompt, references }
}

/** One thing in a finished picture becomes different. The picture itself goes first. */
export const changePrompt = (comic: Comic, panel: Panel, wish: string): PanelPrompt => {
  const shown = panel.people.flatMap((id) => comic.people.find((p) => p.id === id && p.picture) ?? [])
  return {
    prompt: [
      'Picture 1 is a finished panel of a comic.',
      `Change only this: ${stop(plain(wish))}`,
      'Everything else stays exactly as it is: the people, their faces and clothes, where they stand, the place, the light, the colours, the way of drawing, the cut of the picture.',
      ...shown.map((p, i) => `Picture ${i + 2} shows ${p.name}, only as a reminder: ${stop(plain(p.looks))}`),
      NO_WORDS,
    ].join('\n'),
    references: [...(panel.picture ? [panel.picture] : []), ...shown.map((p) => p.picture!)],
  }
}

const text: Schema = { type: 'string' }
const object = (properties: { [key: string]: Schema }): Schema => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false })
const array = (items: Schema): Schema => ({ type: 'array', items })
const pick = (...values: string[]): Schema => ({ type: 'string', enum: values })

export const SCRIPT_SCHEMA: Schema = object({
  title: text,
  people: array(object({ name: text, looks: text })),
  pages: array(
    object({
      lively: { type: 'boolean' },
      panels: array(
        object({
          scene: text,
          shot: pick('wide', 'middle', 'close'),
          size: pick('small', 'normal', 'big'),
          people: array(text),
          words: array(object({ kind: pick('speech', 'thought', 'shout', 'whisper', 'caption', 'sound'), who: text, text })),
        }),
      ),
    }),
  ),
})

/** Asks for the script of the whole comic. `pages` counts without the cover. */
export const scriptPrompt = (story: string, pages: number): string => `You adapt a story into the script of a comic. Keep the story, its order, its jokes and its ending. Write in the language of the story.

Make exactly ${pages} pages with 3 to 6 panels each. One page may be a single big panel where the story holds its breath.

People: everyone who is seen, each with a name as the story uses it and with "looks": age, build, skin, hair, face, clothes with colours, one thing they always carry or wear. What the story says about looks is law; make up the rest and stay with it. Describe the looks only, never what they do. Animals and things that speak are people too. At most six: whoever is only in the background is described in the scene and not listed.

For each panel:
- scene: one or two sentences on what one sees: where, who, doing what, from which side the light comes. One moment, not a sequence. No words that should be read.
- shot: change it from panel to panel.
- size: "big" for the moments that matter, "small" for beats and details. Not more than one big panel a page.
- people: who is seen, from left to right, by name. Put the one who speaks first on the left.
- words: in reading order, at most three, none is fine. Under 18 words each. Take what people say from the story, shortened. Use "caption" only for what cannot be seen. Silent panels are good.
  kind: speech, thought, shout, whisper, caption, or sound (one drawn word like "SPLASH").
  who: the name of the one who says or thinks it, "" for captions and sounds.
  Put *stars* around a word that is said louder.

lively: true for pages with a chase, a fight or a storm.

The story:

${story.trim()}`

/** `frame` says how the company's models count: each has its own order of the four sides. */
export const findPrompt = (people: { name: string; looks: string }[], field: string, frame: string): string => `This is one panel of a comic. Find the head of each of these characters in it:
${people.map((p) => `- ${p.name}: ${plain(p.looks)}`).join('\n')}

For each one that is in the picture give the name exactly as above, and ${field}: the box around the head as ${frame}.
Leave out those who are not in the picture.`

export const findSchema = (field: string): Schema => object({ found: array(object({ name: text, [field]: array({ type: 'integer' }) })) })
