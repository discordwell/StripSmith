import type { Script } from '../comic/build.ts'
import type { Size } from '../comic/grid.ts'

/**
 * Makes a first script out of a story without any model: what is in quotation marks becomes balloons,
 * the rest becomes captions. It is plain, it costs nothing, and not a word is lost. A person makes it good.
 */

type Kind = 'speech' | 'thought' | 'shout' | 'whisper'
type Beat = { kind: 'told'; text: string } | { kind: Kind; text: string; who: string }
type ScriptPanel = Script['pages'][number]['panels'][number]

const QUOTES = /[“„]([^“”„]+)[“”]|"([^"]+)"|«\s*([^»]+?)\s*»|»\s*([^«]+?)\s*«|‘([^‘]+?)’(?!\p{L})|(?<![\p{L}\p{N}])'([^\n]+?)'(?!\p{L})/gu

const VERBS: Record<Kind, string> = {
  speech: 'said|says|asked|asks|replied|answered|added|told|began|went on|explained|laughed|giggled|sighed|sagte|sagt|fragte|antwortete|rief aus|dit|dijo|preguntó|demanda',
  shout: 'shouted|shouts|yelled|cried|called|screamed|roared|exclaimed|bellowed|rief|schrie|brüllte|cria|gritó',
  whisper: 'whispered|whispers|muttered|murmured|mumbled|breathed|flüsterte|murmelte|murmura|susurró',
  thought: 'thought|thinks|wondered|dachte|überlegte|pensa|pensó',
}
const ANY_VERB = Object.values(VERBS).join('|')
/** "Pip", "Sarah Chen", "the moon", "der alte Fuchs". */
const NAME = String.raw`(?:(?:the|a|an|der|die|das|le|la|el)\s+)?(?:(?:old|little|young|big|alte|kleine|große)\s+)?\p{L}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)?`
const AFTER = new RegExp(String.raw`^[\s,.!?…-]*(?:(${ANY_VERB})\s+(${NAME})|(${NAME})\s+(${ANY_VERB})\b)`, 'iu')
const BEFORE = new RegExp(String.raw`(${NAME})\s+(?:\p{Ll}+\s+){0,3}?(${ANY_VERB})\b[^.!?]*[,:]?\s*$`, 'iu')
const PRONOUN = /^(he|she|it|they|i|we|you|er|sie|es|ich|wir|il|elle|je|él|ella|yo|his|her|their|my|the|a|an)$/i
const WORD = /[\p{L}\p{N}'’-]+/gu

const words = (s: string): number => s.match(WORD)?.length ?? 0
const tidy = (s: string): string => s.replace(/\s+/g, ' ').trim()
const upper = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1)

const kindOf = (verb: string | undefined, text: string): Kind => {
  const v = verb?.toLowerCase()
  for (const k of ['shout', 'whisper', 'thought'] as const) if (v && new RegExp(`^(${VERBS[k]})$`, 'i').test(v)) return k
  return /!$/.test(text) && words(text) <= 6 ? 'shout' : 'speech'
}

const isHeading = (p: string): boolean => words(p) <= 9 && !/[.!?…,:;"”“»«]$/.test(p) && !/["“„«»]/.test(p)

/** Splits after full stops, and puts very short sentences together again. */
const sentences = (s: string): string[] => {
  const parts = tidy(s).match(/[^.!?…]+(?:[.!?…]+[”"’)]*|$)/gu)?.map(tidy).filter((p) => p !== '') ?? []
  const out: string[] = []
  for (const p of parts) {
    const last = out[out.length - 1]
    if (last !== undefined && words(last) + words(p) <= 16) out[out.length - 1] = `${last} ${p}`
    else out.push(p)
  }
  return out
}

/** A narrated bit that only says who speaks ("said Pip.") is not worth a caption. */
const isTag = (s: string): boolean => words(s) <= 5 && new RegExp(String.raw`\b(${ANY_VERB})\b`, 'iu').test(s)

const escaped = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const mentions = (text: string, name: string): number => text.search(new RegExp(String.raw`(?<!\p{L})${escaped(name)}(?!\p{L})`, 'iu'))
const tidyName = (who: string): string => tidy(who).replace(/^(the|a|an|der|die|das|le|la|el)\s/i, (x) => x.toLowerCase())
/** "On the ferry, the captain turned the wheel": the captain. */
const SUBJECT = /(?:^|[.!?,]\s+)((?:the|der|die|das|le|la|el)\s+\p{L}+)(?=[^.!?]*[.!?]?\s*(?:\p{L}+\s+\p{L}+\s*)?$)/iu
const TAG = new RegExp(String.raw`^[\s,.!?…-]*(?:(?:${ANY_VERB})\s+${NAME}|${NAME}\s+(?:${ANY_VERB}))\b[\s,]*(?:(?:and|und|et|y)\s+)?`, 'iu')

/** `known` are the people found so far; `talkers` are those who spoke, in turn. */
const beatsOf = (paragraph: string, known: string[], talkers: string[]): Beat[] => {
  const beats: Beat[] = []
  const dash = /^[—–-]\s*(.+)$/u.exec(paragraph)
  const text = dash ? `“${dash[1]!}”` : paragraph
  let at = 0
  let said = false
  const say = (who: string): string => {
    const name = tidyName(who)
    if (name !== '' && talkers[talkers.length - 1] !== name) talkers.push(name)
    return name
  }
  const tell = (s: string): void => {
    const rest = said ? s.replace(TAG, '') : s
    for (const t of sentences(rest.replace(/^[\s,.;:!?-]+/, ''))) {
      if (!/\p{L}/u.test(t) || isTag(t)) continue
      beats.push({ kind: 'told', text: upper(t.replace(/[,:;]$/, '.')) })
      // Whoever a sentence begins with is the one meant by the next "he" or "she".
      const actor = known.find((n) => mentions(t, n) === 0)
      if (actor) say(actor)
    }
  }
  let here: string | null = null
  for (const m of text.matchAll(QUOTES)) {
    const quote = tidy(m.slice(1).find((g) => g !== undefined) ?? '')
    const before = text.slice(at, m.index)
    const rest = (text.slice(m.index + m[0].length).split(/["“„«]/)[0] ?? '').split(/(?<=[.!?])\s/)[0]!
    const after = AFTER.exec(rest)
    const lead = BEFORE.exec(before)
    const named = [after?.[2] ?? after?.[3], lead?.[1]].find((n) => n !== undefined && !PRONOUN.test(n))
    const verb = after?.[1] ?? after?.[4] ?? lead?.[2] ?? new RegExp(String.raw`\b(${ANY_VERB})\b`, 'iu').exec(rest)?.[1]
    const nearVerb = known.find((n) => (verb && !after ? mentions(rest, n) >= 0 : mentions(rest.trimStart(), n) === 0))
    // Who acts in front of the words says them, unless somebody else is named as the speaker.
    const acting = known.filter((n) => mentions(before, n) >= 0).sort((x, y) => mentions(before, x) - mentions(before, y))[0] ?? SUBJECT.exec(before)?.[1]
    const pronoun = after !== null || lead !== null
    const turn = talkers[talkers.length - (pronoun ? 1 : 2)] ?? talkers[talkers.length - 1] ?? ''
    tell(before)
    const who = say(named ?? nearVerb ?? here ?? acting ?? turn)
    here = who || null
    const last = beats[beats.length - 1]
    // "Tonight," said Pip, "just do that bit." is one sentence.
    if (last && last.kind !== 'told' && last.who === who && last.text.endsWith(',') && !/[.!?]/.test(before)) last.text = `${last.text} ${quote}`
    else beats.push({ kind: kindOf(verb, quote), text: quote, who })
    said = true
    at = m.index + m[0].length
  }
  tell(text.slice(at))
  return beats.map((b) => (b.kind === 'told' ? b : { ...b, text: b.text.replace(/,$/, '.') }))
}

const LONGEST = 4

export const splitStory = (story: string, wanted: number): Script => {
  const paragraphs = story
    .replace(/\r/g, '')
    .split(/\n\s*\n|\n/)
    .map(tidy)
    .filter((p) => /[\p{L}\p{N}]/u.test(p))
  const title = paragraphs.length > 1 && isHeading(paragraphs[0]!) ? paragraphs.shift()! : ''
  // First round: who is there? Second round: who says what?
  const talkers: string[] = []
  for (const p of paragraphs) beatsOf(p, [], talkers)
  const known = [...new Set(talkers.filter((t) => t !== ''))]
  talkers.length = 0
  const panels: (ScriptPanel & { fresh: boolean })[] = []
  let fresh = true
  let headed = false
  for (const p of paragraphs) {
    const beats: Beat[] = isHeading(p) ? [{ kind: 'told', text: p }] : beatsOf(p, known, talkers)
    if (isHeading(p)) fresh = true
    const afterHeading = headed
    headed = isHeading(p)
    let open: ScriptPanel | null = afterHeading ? panels[panels.length - 1]! : null
    for (const b of beats) {
      const talk = open ? open.words.filter((w) => w.kind !== 'caption').length : 0
      const full: boolean = !open || (b.kind === 'told' ? open.words.length > (afterHeading && open === panels[panels.length - 1] && open.words.length === 1 ? 1 : 0) : talk >= 2 || (talk === 1 && words(b.text) + words(open.words[open.words.length - 1]!.text) > 24))
      if (full || !open) {
        open = { scene: '', shot: 'middle', size: 'normal', people: [], words: [] }
        panels.push({ ...open, fresh })
        open = panels[panels.length - 1]!
        fresh = false
      }
      if (b.kind === 'told') open.words.push({ kind: 'caption', who: '', text: b.text })
      else open.words.push({ kind: b.kind, who: b.who, text: b.text })
    }
  }

  const people = [...new Map(talkers.filter((t) => t !== '').map((t) => [t.toLowerCase(), upper(t)])).values()]
  const seen = (text: string): string[] => people.filter((p) => mentions(text, p) >= 0)
  let last: string[] = []
  panels.forEach((p, i) => {
    const told = p.words.filter((w) => w.kind === 'caption').map((w) => w.text).join(' ')
    const here = [...new Set([...p.words.map((w) => upper(w.who)).filter((w) => w !== ''), ...seen(told)])]
    p.people = here
    const talk = p.words.filter((w) => w.kind !== 'caption')
    // Two who talk to each other are both seen, and the first speaker stands on the left.
    if (talk.length > 0 && here.length === 1 && i % 3 !== 2) p.people = [...here, ...last.filter((n) => !here.includes(n)).slice(0, 1)]
    if (here.length > 0) last = here
    p.scene = told || p.people.join(' and ')
    p.shot = talk.length === 0 ? 'wide' : p.people.length === 1 ? 'close' : 'middle'
    p.size = (talk.length === 0 && words(told) > 14) || p.fresh ? 'big' : words(p.words.map((w) => w.text).join(' ')) <= 6 ? 'small' : 'normal'
  })

  const count = Math.max(1, Math.max(wanted, Math.ceil(panels.length / 6)))
  const pages: Script['pages'] = []
  let left = panels.length
  let at = 0
  while (left > 0) {
    const room = Math.max(1, count - pages.length)
    let take = Math.min(left, Math.max(2, Math.round(left / room)))
    const turn = panels.slice(at + 2, at + take + 1).findIndex((p) => p.fresh)
    if (turn >= 0) take = turn + 2
    const mine = panels.slice(at, at + take)
    let big = 0
    pages.push({
      lively: false,
      panels: mine.map(({ fresh: _fresh, ...p }): ScriptPanel => {
        const size: Size = p.size === 'big' && ++big > 1 ? 'normal' : p.size
        return { ...p, size, words: p.words.slice(0, LONGEST) }
      }),
    })
    at += take
    left -= take
  }
  return { title, people: people.map((name) => ({ name, looks: '' })), pages }
}

/** A page holds about this many words of a story. */
export const pagesFor = (story: string): number => Math.min(20, Math.max(2, Math.round(words(story) / 60)))
