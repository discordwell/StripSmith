import type { Script } from '../comic/build.ts'
import type { Size } from '../comic/grid.ts'

/**
 * Makes a first script out of a story without any model: what is in quotation marks becomes balloons,
 * the rest becomes captions. It is plain, it costs nothing, and not a word is lost. A person makes it good.
 */

type Kind = 'speech' | 'thought' | 'shout' | 'whisper'
/** `seen` is how somebody says it ("rubbing her eyes"): not worth a caption, but worth a place in the drawing. */
type Beat = { kind: 'told' | 'seen' | 'sound'; text: string } | Said
type Said = { kind: Kind; text: string; who: string }
const isSaid = (b: Beat): b is Said => b.kind !== 'told' && b.kind !== 'seen' && b.kind !== 'sound'
type ScriptPanel = Script['pages'][number]['panels'][number]

const QUOTES = /[“„]([^“”„]+)[“”]|"([^"]+)"|«\s*([^»]+?)\s*»|»\s*([^«]+?)\s*«|‘([^‘]+?)’(?!\p{L})|(?<![\p{L}\p{N}])'([^\n]+?)'(?!\p{L})/gu

const VERBS: Record<Kind, string> = {
  speech: 'said|says|asked|asks|replied|answered|added|told|began|went on|explained|laughed|giggled|sighed|sagte|sagt|fragte|antwortete|rief aus|dit|dijo|preguntó|demanda',
  shout: 'shouted|shouts|yelled|cried|called|screamed|roared|exclaimed|bellowed|rief|schrie|brüllte|cria|gritó',
  whisper: 'whispered|whispers|muttered|murmured|mumbled|breathed|flüsterte|murmelte|murmura|susurró',
  thought: 'thought|thinks|wondered|dachte|überlegte|pensa|pensó',
}
const ANY_VERB = Object.values(VERBS).join('|')
const ARTICLE = '[Tt]he|[Aa]n?|[Dd]er|[Dd]ie|[Dd]as|[Ll]e|[Ll]a|[Ee]l'
const TITLE = 'Mr|Mrs|Ms|Miss|Dr|Herr|Frau|Madame|Monsieur|Uncle|Aunt|Auntie|Captain|Professor|King|Queen|Onkel|Tante|Opa|Oma'
/** "Pip", "Sarah Chen", "Mr Okafor", "the moon", "der alte Fuchs", and the little words that stand for them. */
const NAME = String.raw`(?:(?:${ARTICLE})\s+(?:(?:old|little|young|big|alte|kleine|große)\s+)?\p{L}[\p{L}'’-]*|(?:(?:${TITLE})\.?\s+)?\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)?|he|she|it|they|er|sie|es|il|elle|él|ella|I|ich|je|yo)`
// No "i" flag: with it a small letter would pass for the capital of a name.
const AFTER = new RegExp(String.raw`^[\s,.!?…-]*(?:(${ANY_VERB})\s+(${NAME})|(${NAME})\s+(${ANY_VERB})(?!\p{L}))`, 'u')
const BEFORE = new RegExp(String.raw`(?<!\p{L})(${NAME})\s+(?:\p{Ll}+\s+){0,3}?(${ANY_VERB})(?!\p{L})[^.!?]*[,:]?\s*$`, 'u')
const PRONOUN = /^(he|she|it|they|i|we|you|er|sie|es|ich|wir|il|elle|je|él|ella|yo|his|her|their|my|then|so|but|and|now|when|da|dann|und|aber)\b/i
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

/** A narrated bit that only says who speaks ("said Pip.") is not worth a caption. */
const isTag = (s: string): boolean => words(s) <= 5 && new RegExp(String.raw`\b(${ANY_VERB})\b`, 'iu').test(s)

/** "Pff." One word that stands alone is a sound. */
const isNoise = (s: string): boolean => /^\p{L}{2,9}[.!…]*$/u.test(s)
/** "clack clack clack", "bonk, bonk, bonk" */
const REPEATED = /(?<!\p{L})(\p{L}{3,9})(?:[\s,!]+\1(?!\p{L})){1,}/iu

/** Splits after full stops, and puts very short sentences together again. */
const sentences = (s: string): string[] => {
  const parts = tidy(s).match(/[^.!?…]+(?:[.!?…]+[”"’)]*|$)/gu)?.map(tidy).filter((p) => p !== '') ?? []
  const out: string[] = []
  for (const p of parts) {
    const last = out[out.length - 1]
    if (last !== undefined && words(last) + words(p) <= 16 && !isNoise(p) && !isNoise(last)) out[out.length - 1] = `${last} ${p}`
    else out.push(p)
  }
  return out
}

const escaped = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const mentions = (text: string, name: string): number => text.search(new RegExp(String.raw`(?<!\p{L})${escaped(name)}(?!\p{L})`, 'iu'))
const tidyName = (who: string): string => tidy(who).replace(/^(the|a|an|der|die|das|le|la|el)\s/i, (x) => x.toLowerCase())
/** "On the ferry, the captain turned the wheel": the captain. */
const SUBJECT = /(?:^|[.!?,]\s+)((?:the|der|die|das|le|la|el)\s+\p{L}+)(?=[^.!?]*[.!?]?\s*(?:\p{L}+\s+\p{L}+\s*)?$)/iu
const TAG = new RegExp(String.raw`^[\s,.!?…-]*(?:(?:${ANY_VERB})\s+${NAME}|${NAME}\s+(?:${ANY_VERB}))(?!\p{L})[\s,]*(?:(?:and|und|et|y)\s+)?`, 'u')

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
    const tag = said ? TAG.exec(s) : null
    let rest = tag ? s.slice(tag[0].length) : s
    if (tag && !/(and|und|et|y)\s+$/i.test(tag[0])) {
      const [how, ...after] = rest.split(/(?<=[.!?…])\s+/)
      // "asked him one Monday" is nothing to look at; "rubbing her eyes" is.
      if (/\p{L}/u.test(how ?? '') && !/^(him|her|them|me|us|to|ihn|ihm|ihr|sie)\b/i.test(how!)) beats.push({ kind: 'seen', text: tidy(how!) })
      rest = after.join(' ')
    }
    for (const t of sentences(rest.replace(/^[\s,.;:!?-]+/, ''))) {
      if (!/\p{L}/u.test(t)) continue
      if (isNoise(t)) {
        beats.push({ kind: 'sound', text: t.replace(/[.]$/, '') })
        continue
      }
      beats.push({ kind: 'told', text: upper(t.replace(/[,:;]$/, '.')) })
      const noise = REPEATED.exec(t)
      if (noise) for (let n = 0; n < Math.min(3, words(noise[0])); n++) beats.push({ kind: 'sound', text: noise[1]! })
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
    // Whoever is called by name at the start of the words is not the one who says them.
    const called = known.find((n) => mentions(quote, n) === 0 && /^[!,]/.test(quote.slice(n.length)))
    const others = talkers.filter((t) => t !== called)
    const turn = others[others.length - (pronoun || called ? 1 : 2)] ?? others[others.length - 1] ?? ''
    // "Then he said," in front of the words goes into the tail of the balloon.
    tell(before.replace(/(^|[.!?…]\s+)([^.!?…]*[,:])\s*$/u, (all, start: string, lead: string) => (isTag(lead) ? start : all)))
    if (called) say(called)
    const who = say(named ?? nearVerb ?? here ?? acting ?? turn)
    here = who || null
    const last = beats[beats.length - 1]
    // "Tonight," said Pip, "just do that bit." is one sentence.
    if (last !== undefined && isSaid(last) && last.who === who && last.text.endsWith(',') && !/[.!?]/.test(before)) last.text = `${last.text} ${quote}`
    else beats.push({ kind: kindOf(verb, quote), text: quote, who })
    said = true
    at = m.index + m[0].length
  }
  tell(text.slice(at))
  return beats.map((b) => (!isSaid(b) ? b : { ...b, text: b.text.replace(/,$/, '.') }))
}

const NO_NAMES = new Set('Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Christmas Easter English God'.split(' '))

/** Names that the telling uses, also of people who never stand next to a "said". */
const namesIn = (paragraphs: string[]): string[] => {
  const told = paragraphs.map((p) => p.replace(QUOTES, ' ')).join('\n')
  const titled = [...told.matchAll(new RegExp(String.raw`(?<!\p{L})(?:${TITLE})\.?\s+\p{Lu}\p{L}+`, 'gu'))].map((m) => m[0])
  // Capitals in the middle of a sentence are names, except in German, where every noun has one.
  const inside = [...told.matchAll(/(?<=[\p{L},;] )\p{L}[\p{L}'’-]*/gu)].map((m) => m[0])
  const capitals = inside.filter((w) => /^\p{Lu}\p{Ll}/u.test(w) && !NO_NAMES.has(w))
  const often = capitals.length > inside.length * 0.12 ? [] : capitals.map((w) => w.replace(/['’]s$/, '')).filter((w, i, all) => all.indexOf(w) !== i)
  return [...titled, ...often.filter((w) => !titled.some((t) => t.includes(w)))]
}

/** Balloons, captions and sounds in one panel at most. */
const MOST_WORDS = 6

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
  const known = [...new Set([...talkers.filter((t) => t !== ''), ...namesIn(paragraphs)])]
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
      if (b.kind === 'seen') {
        if (open) open.scene = tidy(`${open.scene} ${b.text}`)
        continue
      }
      if (b.kind === 'sound' && open) {
        open.words.push({ kind: 'sound', who: '', text: b.text })
        continue
      }
      const talk = open ? open.words.filter((w) => w.kind !== 'caption' && w.kind !== 'sound').length : 0
      const full: boolean = !open || (b.kind === 'told' ? open.words.length > (afterHeading && open === panels[panels.length - 1] && open.words.length === 1 ? 1 : 0) : talk >= 2 || (talk === 1 && words(b.text) + words(open.words[open.words.length - 1]!.text) > 24))
      if (full || !open) {
        open = { scene: '', shot: 'middle', size: 'normal', people: [], words: [] }
        panels.push({ ...open, fresh })
        open = panels[panels.length - 1]!
        fresh = false
      }
      open.words.push(isSaid(b) ? b : { kind: b.kind === 'sound' ? 'sound' : 'caption', who: '', text: b.text })
    }
  }

  const people = [...new Map(talkers.filter((t) => t !== '').map((t) => [t.toLowerCase(), upper(t)])).values()]
  const seen = (text: string): string[] => people.filter((p) => mentions(text, p) >= 0)
  let last: string[] = []
  panels.forEach((p, i) => {
    const told = p.words.filter((w) => w.kind === 'caption').map((w) => w.text).join(' ')
    const here = [...new Set([...p.words.map((w) => upper(w.who)).filter((w) => w !== ''), ...seen(told)])]
    p.people = here
    const talk = p.words.filter((w) => w.kind !== 'caption' && w.kind !== 'sound')
    // Two who talk to each other are both seen, and the first speaker stands on the left.
    if (talk.length > 0 && here.length === 1 && i % 3 !== 2) p.people = [...here, ...last.filter((n) => !here.includes(n)).slice(0, 1)]
    if (here.length > 0) last = here
    p.scene = tidy(`${told || p.people.join(' and ')} ${p.scene}`)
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
        return { ...p, size, words: p.words.slice(0, MOST_WORDS) }
      }),
    })
    at += take
    left -= take
  }
  return { title, people: people.map((name) => ({ name, looks: '' })), pages }
}

/** A page holds about this many words of a story. */
export const pagesFor = (story: string): number => Math.min(20, Math.max(2, Math.round(words(story) / 60)))
