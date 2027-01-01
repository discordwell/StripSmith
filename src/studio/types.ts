import type { Figure } from '../comic/types.ts'

export type PictureOrder = {
  prompt: string
  /** Pictures of the people, in the order in which the prompt counts them. */
  references: Blob[]
  /** Width divided by height of the place that the picture fills. */
  shape: number
}

/** A company that writes and draws with the user's own key. */
export type Studio = {
  id: 'openai' | 'google'
  name: string
  /** Dollars. Shown before anything is asked for. */
  prices: { picture: number; reference: number; look: number; script: number }
  /** Free of charge. Throws when the key does not work. */
  check: (signal?: AbortSignal) => Promise<void>
  draw: (order: PictureOrder, signal?: AbortSignal) => Promise<Blob>
  /** Answers in the shape of the JSON schema. */
  write: (prompt: string, schema: Schema, signal?: AbortSignal) => Promise<unknown>
  /** Finds the mouths of the named people in a picture. */
  find: (picture: Blob, people: { id: string; name: string; looks: string }[], signal?: AbortSignal) => Promise<Figure[]>
}

export type Schema = { type: string; [key: string]: unknown }

export type TroubleKind = 'key' | 'credit' | 'busy' | 'refused' | 'offline' | 'other'

/** Something went wrong at the company. The message is meant for the person. */
export class Trouble extends Error {
  readonly kind: TroubleKind
  /** Seconds to wait, when the company says so. */
  readonly wait: number | undefined
  constructor(kind: TroubleKind, message: string, wait?: number) {
    super(message)
    this.kind = kind
    this.wait = wait
  }
}
