/** A point as a fraction (0 to 1) of whatever it lies in: a panel or a picture. */
export type Spot = { x: number; y: number }

export type WordsKind = 'speech' | 'thought' | 'shout' | 'whisper' | 'caption' | 'sound' | 'title'

/** One balloon, caption or drawn sound. */
export type Words = {
  id: string
  kind: WordsKind
  /** `*stars*` mark words that are said louder. */
  text: string
  /** Who says it: a person's id. Empty, unknown or not in the picture: the voice comes from outside the panel. */
  who?: string
  /** Middle of the balloon in the panel. Missing = the program places it. */
  at?: Spot
  /** Into how many lines it is broken. Written down together with the place, so that a moved balloon keeps its shape. */
  lines?: number
  /** True once a person has moved it. Such a balloon stays where it is when the page or the picture changes. */
  hand?: boolean
  /** Tip of the tail in the panel. Missing = it points at the speaker's mouth. */
  tip?: Spot
  /** 1 = normal. */
  size?: number
  /** Degrees, for sounds. */
  turn?: number
  colour?: string
}

/** Where a person is in a picture. The tail of their balloon points here. */
export type Figure = { who: string; mouth: Spot; head: number }

/** A picture that belongs to a panel. The bytes live in the picture store under `id`. */
export type Picture = {
  id: string
  width: number
  height: number
  figures: Figure[]
  /** The person's own photo or drawing. */
  own?: boolean
}

/** Which part of the picture the panel shows. zoom 1 = just covers the panel. */
export type View = { x: number; y: number; zoom: number }

export type Shot = 'wide' | 'middle' | 'close'

export type Panel = {
  id: string
  /** What one sees. Goes to the picture model, and stands in the panel as a sketch until there is a picture. */
  scene: string
  shot: Shot
  /** People in the picture, from left to right. */
  people: string[]
  words: Words[]
  picture?: Picture
  /** Earlier pictures of this panel, newest first. */
  earlier?: Picture[]
  view?: View
  /** A cut-out that steps over the frame, in the same place as the picture. */
  front?: Picture
  frame?: 'line' | 'none' | 'bleed'
}

/** How a page is cut into panels. `rows` go down the page, `cols` go across. The order of the leaves is the reading order. */
export type Grid =
  | 'panel'
  | { rows: GridPart[]; tilt?: number }
  | { cols: GridPart[]; tilt?: number }
export type GridPart = [share: number, grid: Grid]

export type Page = {
  id: string
  grid: Grid
  panels: Panel[]
}

export type Person = {
  id: string
  name: string
  /** What they look like, in words. Goes into every prompt. */
  looks: string
  /** The reference picture that is handed to the picture model for every panel they are in. */
  picture?: Picture
}

export type Comic = {
  id: string
  title: string
  by: string
  story: string
  /** Id of a look from looks.ts. */
  look: string
  capitals: boolean
  people: Person[]
  pages: Page[]
  /** The first page is a cover and carries the title. */
  cover: boolean
  /** Dollars that its script and pictures have cost so far, as far as the price lists tell. */
  spent?: number
  changed: number
}

export const newId = (): string => Math.random().toString(36).slice(2, 10)
