import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Comic, Panel, Person } from '../comic/types.ts'
import { choose, go, turnTo, useApp } from '../store/app.ts'
import { forgetKey, keepKey, studioFor, useStudio } from '../studio/key.ts'
import { changePrompt } from '../studio/prompts.ts'
import { forgetTrouble, isHalted, order, panelPrice, stopDrawing, useQueue, type Job } from '../studio/queue.ts'
import { Trouble, type Studio } from '../studio/types.ts'

export const dollars = (v: number): string => `$${v < 0.01 ? '0.01' : v.toFixed(2)}`
const many = (n: number, one: string, more: string): string => (n === 1 ? one : `${n} ${more}`)

// The dialog for the key can be asked for from anywhere.
let asked = false
const listeners = new Set<() => void>()
export const askForKey = (on: boolean): void => {
  asked = on
  for (const f of listeners) f()
}
const useAsked = (): boolean =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    () => asked,
  )

/** People who are in these panels and have no picture to be recognised by. */
const unseen = (comic: Comic, panels: Panel[]): Person[] => comic.people.filter((p) => !p.picture && panels.some((q) => q.people.includes(p.id)))

const priceOf = (studio: Studio, comic: Comic, panels: Panel[], people: Person[]): number => {
  // Panels are priced as if their people already had their pictures, because by then they have.
  const withPictures: Comic = { ...comic, people: comic.people.map((p) => (p.picture ? p : { ...p, picture: { id: '', width: 2, height: 3, figures: [] } })) }
  return people.length * studio.prices.picture + panels.reduce((sum, p) => sum + panelPrice(studio, withPictures, p), 0)
}

/** What all pictures of a new comic will cost, before its script exists: four to five panels a page, three people. */
export const guess = (studio: Studio, pages: number): number => {
  const { picture, reference, look } = studio.prices
  return 3 * picture + (pages * 4.5 + 1) * (picture + 2.2 * reference + look)
}

/** Draws panels or a person. The price stands on the button; nothing is spent without it. */
export function DrawButton({ panels = [], person, main = false }: { panels?: Panel[]; person?: Person; main?: boolean }): ReactNode {
  const comic = useApp((a) => a.comic)
  const studio = useStudio()
  const { jobs } = useQueue()
  const people = person ? [person] : unseen(comic, panels)
  const ids = [...people.map((p) => p.id), ...panels.map((p) => p.id)]
  const busy = jobs.some((j) => j.state !== 'failed' && ids.includes(j.id))
  const again = person ? person.picture !== undefined : panels.length === 1 && panels[0]!.picture !== undefined
  const what = person ? (again ? 'Draw again' : 'Draw') : panels.length === 1 ? (!again ? 'Draw it' : panels[0]!.picture!.own ? 'Have one drawn instead' : 'Draw again') : `Draw ${panels.length} pictures`
  const extra = studio && !person && people.length > 0 ? ` and ${many(people.length, people[0]!.name, 'people')}` : ''
  const price = studio ? `, about ${dollars(priceOf(studio, comic, panels, people))}` : ''
  return (
    <button
      className={main ? 'main' : ''}
      disabled={busy}
      onClick={() => {
        if (!studio) askForKey(true)
        else order(studio, [...people.map((p) => ({ kind: 'person' as const, id: p.id })), ...panels.map((p) => ({ kind: 'panel' as const, id: p.id }))])
      }}
    >
      {busy ? 'Drawing…' : what + extra + price}
    </button>
  )
}

/** Says what should be different in a finished picture. Only there with a key, because only then it can be done. */
export function WishLine({ panel }: { panel: Panel }): ReactNode {
  const comic = useApp((a) => a.comic)
  const studio = useStudio()
  const { jobs } = useQueue()
  const [wish, setWish] = useState('')
  if (!studio || !panel.picture) return null
  const busy = jobs.some((j) => j.state !== 'failed' && j.id === panel.id)
  const price = studio.prices.picture + changePrompt(comic, panel, wish).references.length * studio.prices.reference + studio.prices.look
  return (
    <form
      className="wish"
      onSubmit={(e) => {
        e.preventDefault()
        order(studio, [{ kind: 'panel', id: panel.id, wish }])
        setWish('')
      }}
    >
      <label>
        Change only this
        <input value={wish} onChange={(e) => setWish(e.target.value)} placeholder="Her boots are green" />
      </label>
      {wish.trim() !== '' && <button disabled={busy}>Change it, about {dollars(price)}</button>}
    </form>
  )
}

export function JobLine({ id }: { id: string }): ReactNode {
  const job = useQueue().jobs.find((j) => j.id === id)
  if (job?.state !== 'failed') return null
  return <p className="bad">{job.trouble}</p>
}

/** "Page 6, panel 2" or a name. */
const placeOf = (comic: Comic, job: Job): string => {
  if (job.kind === 'person') return comic.people.find((p) => p.id === job.id)?.name ?? 'A person'
  const page = comic.pages.findIndex((p) => p.panels.some((q) => q.id === job.id))
  return page < 0 ? 'A panel' : `Page ${page + 1}, panel ${comic.pages[page]!.panels.findIndex((q) => q.id === job.id) + 1}`
}

/** What is still to be drawn, what it costs, and how far it is. */
export function DrawBar(): ReactNode {
  const comic = useApp((a) => a.comic)
  const studio = useStudio()
  const { jobs, done, total } = useQueue()
  const atPeople = useApp((a) => a.chosen.kind === 'people')
  const mine = jobs.filter((j) => j.comic === comic.id)
  const open = mine.filter((j) => j.state !== 'failed')
  const failed = mine.filter((j) => j.state === 'failed')
  const missing = comic.pages.flatMap((p) => p.panels).filter((p) => !p.picture)
  const people = comic.people.filter((p) => !p.picture)
  const sofar = comic.spent ? ` This comic so far: about ${dollars(comic.spent)}.` : ''

  if (open.length > 0)
    return (
      <div className="drawbar">
        <progress max={Math.max(1, total)} value={done} aria-label="Drawing" />
        <span>
          {isHalted() ? `Stopping. ${many(open.length, 'One ordered picture is', 'ordered pictures are')} still on the way.` : `Drawing ${Math.min(done + 1, total)} of ${total}.`}
          {sofar}
        </span>
        {!isHalted() && open.some((j) => j.state === 'waiting') && <button onClick={stopDrawing}>Stop</button>}
      </div>
    )
  if (failed.length > 0) {
    const first = failed[0]!
    const panels = failed.flatMap((j) => (j.kind === 'panel' ? (comic.pages.flatMap((p) => p.panels).find((p) => p.id === j.id) ?? []) : []))
    const persons = failed.flatMap((j) => (j.kind === 'person' ? (comic.people.find((p) => p.id === j.id) ?? []) : []))
    return (
      <div className="drawbar">
        <span className="bad">
          {failed.length === 1 ? placeOf(comic, first) : `${failed.length} pictures did not arrive`}: {first.trouble}
        </span>
        <span className="buttons">
          {failed.length === 1 && (
            <button
              onClick={() => {
                if (first.kind === 'person') return choose({ kind: 'people' })
                turnTo(comic.pages.findIndex((p) => p.panels.some((q) => q.id === first.id)))
                choose({ kind: 'panel', id: first.id })
              }}
            >
              Show
            </button>
          )}
          {studio && <button onClick={() => order(studio, failed)}>Try again, about {dollars(priceOf(studio, comic, panels, persons))}</button>}
          <button onClick={() => askForKey(true)}>Key</button>
          <button onClick={forgetTrouble}>Leave it</button>
        </span>
      </div>
    )
  }
  if (missing.length === 0) return null
  const drawn = comic.pages.flatMap((p) => p.panels).length - missing.length
  return (
    <div className="drawbar">
      {!studio ? (
        <span>{many(missing.length, 'One panel has', 'panels have')} no picture yet. Touch one to put in a photo or a drawing.</span>
      ) : people.length > 0 && drawn === 0 ? (
        <>
          <span>{people.some((p) => p.looks.trim() === '') ? 'First say how the people look.' : 'First the people: how they look here is how they look everywhere.'}</span>
          {!atPeople && <button onClick={() => choose({ kind: 'people' })}>{many(people.length, 'One person', 'people')}</button>}
        </>
      ) : (
        <span>{many(missing.length, 'One panel has', 'panels have')} no picture yet.</span>
      )}
      {studio ? (
        <DrawButton panels={missing} main />
      ) : (
        <span className="buttons">
          <button className="main" onClick={() => go('print')}>
            Print and draw by hand
          </button>
          <button onClick={() => askForKey(true)}>Have them drawn</button>
        </span>
      )}
    </div>
  )
}

export function KeyDialog(): ReactNode {
  const open = useAsked()
  const studio = useStudio()
  const box = useRef<HTMLDialogElement>(null)
  const [key, setKey] = useState('')
  const [stay, setStay] = useState(false)
  const [state, setState] = useState<{ busy: boolean; bad: string }>({ busy: false, bad: '' })
  useEffect(() => {
    if (open) box.current?.showModal()
    else box.current?.close()
  }, [open])
  const close = (): void => {
    setKey('')
    setState({ busy: false, bad: '' })
    askForKey(false)
  }
  const check = async (): Promise<void> => {
    const next = studioFor(key)
    if (!next) {
      setState({ busy: false, bad: /^sk-ant-/.test(key.trim()) ? 'This is a key from Anthropic. They make no pictures.' : 'This is not a key from OpenAI or Google.' })
      return
    }
    setState({ busy: true, bad: '' })
    try {
      await next.check()
      keepKey(key, next, stay)
      close()
    } catch (e) {
      setState({ busy: false, bad: e instanceof Trouble ? e.message : 'The key could not be checked.' })
    }
  }
  return (
    <dialog ref={box} onClose={close} aria-labelledby="keytitle">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void check()
        }}
      >
        <h2 id="keytitle">Who draws?</h2>
        {studio ? (
          <>
            <p>{studio.name} draws, with your key.</p>
            <p className="tip">The prices on the buttons come from the price list. They include a second look at each picture, to find the heads that the balloons point at.</p>
            <div className="buttons">
              <button type="button" className="main" onClick={close}>
                Good
              </button>
              <button type="button" onClick={forgetKey}>
                Take the key out
              </button>
            </div>
          </>
        ) : (
          <>
            <p>
              OpenAI or Google, a few cents a picture. You pay them directly and need a key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">OpenAI</a> or{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google</a>.
            </p>
            <label>
              Key
              <input type="password" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-… or AIza…" />
            </label>
            <label className="check">
              <input type="checkbox" checked={stay} onChange={(e) => setStay(e.target.checked)} />
              Keep it on this device
            </label>
            <p className="tip">The key stays in this browser. Without a key, put your own drawings and photos into the panels.</p>
            {state.bad && <p className="bad">{state.bad}</p>}
            <div className="buttons">
              <button className="main" disabled={state.busy || key.trim() === ''}>
                {state.busy ? 'Checking…' : 'Use this key'}
              </button>
              <button type="button" onClick={close}>
                Not now
              </button>
            </div>
          </>
        )}
      </form>
    </dialog>
  )
}
