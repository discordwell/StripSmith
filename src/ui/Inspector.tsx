import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as edit from '../comic/edit.ts'
import { LAYOUTS, MOST_PANELS } from '../comic/grid.ts'
import { LOOKS, lookOf } from '../comic/looks.ts'
import type { Comic, Page, Panel, Person, Shot, Words, WordsKind } from '../comic/types.ts'
import { newId } from '../comic/types.ts'
import { hasUnknown } from '../lettering/font.ts'
import { change, choose, getApp, say, turnTo, useApp, type Chosen } from '../store/app.ts'
import { keepPicture, pictureUrl } from '../store/pictures.ts'
import { pinsOf } from './Editor.tsx'
import { useFaces } from './faces.tsx'
import { Close, GridIcon, KindIcon, Minus, Plus } from './icons.tsx'
import { dollars, DrawButton, JobLine, WishLine } from './Draw.tsx'
import { useDrawn, usePictures } from './Sheet.tsx'

const KINDS: { kind: WordsKind; name: string }[] = [
  { kind: 'speech', name: 'Says' },
  { kind: 'shout', name: 'Shouts' },
  { kind: 'whisper', name: 'Whispers' },
  { kind: 'thought', name: 'Thinks' },
  { kind: 'caption', name: 'Caption' },
  { kind: 'sound', name: 'Sound' },
]
const speaks = (k: WordsKind): boolean => k !== 'caption' && k !== 'sound' && k !== 'title'

/** Opens the file chooser, or on a phone the camera and the photos. */
export function PictureButton({ onPicture, children }: { onPicture: (file: File) => void; children: ReactNode }): ReactNode {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button onClick={() => input.current?.click()}>{children}</button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onPicture(file)
        }}
      />
    </>
  )
}

/** Puts a picture from the person's own device into a panel. */
export const ownPicture = async (panel: string, file: Blob): Promise<void> => {
  try {
    change(edit.setPicture(panel, { ...(await keepPicture(file)), own: true }))
  } catch (e) {
    say(e instanceof Error ? e.message : 'This picture could not be read.', true)
  }
}

const Steps = ({ label, onStep }: { label: string; onStep: (by: number) => void }): ReactNode => (
  <div className="steps" role="group" aria-label={label}>
    <span>{label}</span>
    <button className="square" onClick={() => onStep(-1)} aria-label={`${label}: smaller`}>
      <Minus />
    </button>
    <button className="square" onClick={() => onStep(1)} aria-label={`${label}: larger`}>
      <Plus />
    </button>
  </div>
)

function WordsPart({ comic, page, panel, words }: { comic: Comic; page: Page; panel: Panel; words: Words }): ReactNode {
  const drawn = useDrawn(comic, page, true)
  const faces = useFaces()
  const field = useRef<HTMLTextAreaElement>(null)
  const at = drawn.panels.find((p) => p.panel.id === panel.id)!
  const pins = pinsOf(at)
  const set = (patch: Partial<Words>, key?: string): void => change(edit.changeWords(panel.id, words.id, patch, pins), key)
  useEffect(() => {
    // A new, empty balloon waits for its words.
    if (words.text === '') field.current?.focus()
  }, [words.id])
  const ink = lookOf(comic.look).ink
  return (
    <>
      {words.kind !== 'title' && (
        <div className="kinds" role="group" aria-label="Kind">
          {KINDS.map(({ kind, name }) => (
            <button key={kind} aria-pressed={words.kind === kind} onClick={() => change(edit.changeKind(panel.id, words.id, kind, pins))}>
              <KindIcon kind={kind} />
              {name}
            </button>
          ))}
        </div>
      )}
      {at.tight && (
        <p className="tight">
          It is tight in this panel.
          <button onClick={() => change(edit.tidyWords(panel.id))}>Make room</button>
        </p>
      )}
      <label>
        {words.kind === 'title' ? 'Title' : 'Words'}
        <textarea ref={field} rows={3} value={words.text} onChange={(e) => set({ text: e.target.value }, `text${words.id}`)} />
      </label>
      {speaks(words.kind) && <p className="tip">*Stars* make a word louder.</p>}
      {hasUnknown(faces, words.text) && <p className="bad">The lettering has no sign for some of these letters.</p>}
      {speaks(words.kind) && (
        <label>
          Who
          <select
            value={words.who ?? ''}
            onChange={(e) => {
              const who = e.target.value
              set({ who })
              // In a panel without a picture whoever speaks is also there.
              if (who !== '' && !panel.picture && !panel.people.includes(who)) change(edit.changePanel(panel.id, { people: [...panel.people, who] }))
            }}
          >
            {comic.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            <option value="">Somebody outside the picture</option>
          </select>
        </label>
      )}
      <Steps label="Size" onStep={(by) => set({ size: Math.min(3, Math.max(0.5, (words.size ?? 1) * (by > 0 ? 1.1 : 1 / 1.1))) }, `size${words.id}`)} />
      {words.kind === 'sound' && (
        <label>
          Turn
          <input type="range" min={-45} max={45} value={words.turn ?? -8} onChange={(e) => set({ turn: Number(e.target.value) }, `turn${words.id}`)} />
        </label>
      )}
      {(words.kind === 'sound' || words.kind === 'title') && (
        <div className="colours" role="group" aria-label="Colour">
          {[...new Set([...ink.sounds, '#ffd400', '#ff5a36', '#37b6e9', '#8bd450', '#ffffff'])].map((c) => (
            <button key={c} style={{ background: c }} aria-pressed={words.colour === c} aria-label={`Colour ${c}`} onClick={() => set({ colour: c })} />
          ))}
        </div>
      )}
      <div className="buttons">
        {words.tip && <button onClick={() => change(edit.freeTail(panel.id, words.id))}>Tail to the mouth</button>}
        {words.kind !== 'title' && (
          <button
            onClick={() => {
              change(edit.removeWords(panel.id, words.id, pins))
              choose({ kind: 'panel', id: panel.id })
            }}
          >
            Remove
          </button>
        )}
      </div>
    </>
  )
}

const SHOTS: { shot: Shot; name: string }[] = [
  { shot: 'wide', name: 'Far' },
  { shot: 'middle', name: 'Middle' },
  { shot: 'close', name: 'Close' },
]

function PanelPart({ comic, page, panel, onSwap, swapping }: { comic: Comic; page: Page; panel: Panel; onSwap: (id: string | null) => void; swapping: boolean }): ReactNode {
  usePictures()
  const drawn = useDrawn(comic, page, true)
  const pins = pinsOf(drawn.panels.find((p) => p.panel.id === panel.id)!)
  const zoom = panel.view?.zoom ?? 1
  const add = (kind: WordsKind): void => {
    const id = newId()
    change(edit.addWords(panel.id, kind, kind === 'sound' ? 'Bang' : '', pins, id))
    choose({ kind: 'words', id, panel: panel.id })
  }
  return (
    <>
      <section>
        <h3>Picture</h3>
        <JobLine id={panel.id} />
        <div className="buttons">
          <DrawButton panels={[panel]} />
          <PictureButton onPicture={(f) => void ownPicture(panel.id, f)}>My own picture</PictureButton>
        </div>
        <WishLine key={panel.picture?.id} panel={panel} />
        {panel.picture && (
          <label>
            Closer
            <input
              type="range"
              min={1}
              max={4}
              step={0.02}
              value={zoom}
              onChange={(e) => change(edit.changePanel(panel.id, { view: { x: panel.view?.x ?? 0.5, y: panel.view?.y ?? 0.5, zoom: Number(e.target.value) } }), `zoom${panel.id}`)}
            />
          </label>
        )}
        {panel.picture && <p className="tip">Drag the picture to move it.</p>}
        {(panel.earlier?.length ?? 0) > 0 && (
          <div className="earlier" role="group" aria-label="Earlier pictures">
            {panel.earlier!.map((p) => {
              const url = pictureUrl(p.id)
              return url ? (
                <button key={p.id} onClick={() => change(edit.setPicture(panel.id, p))} aria-label="Take this earlier picture">
                  <img src={url} alt="" />
                </button>
              ) : null
            })}
          </div>
        )}
        <label>
          What one sees
          <textarea rows={4} value={panel.scene} onChange={(e) => change(edit.changePanel(panel.id, { scene: e.target.value }), `scene${panel.id}`)} />
        </label>
        <div className="pick" role="group" aria-label="How near">
          {SHOTS.map(({ shot, name }) => (
            <button key={shot} aria-pressed={panel.shot === shot} onClick={() => change(edit.changePanel(panel.id, { shot }))}>
              {name}
            </button>
          ))}
        </div>
        {comic.people.length > 0 && (
          <div className="who" role="group" aria-label="Who is in the picture">
            {comic.people.map((p) => {
              const on = panel.people.includes(p.id)
              return (
                <button key={p.id} aria-pressed={on} onClick={() => change(edit.changePanel(panel.id, { people: on ? panel.people.filter((q) => q !== p.id) : [...panel.people, p.id] }))}>
                  {p.name}
                </button>
              )
            })}
          </div>
        )}
      </section>
      <section>
        <h3>Words</h3>
        {panel.words.map((w) => (
          <button key={w.id} className="line" onClick={() => choose({ kind: 'words', id: w.id, panel: panel.id })}>
            <KindIcon kind={w.kind} />
            <span>{w.text.replaceAll('*', '') || '…'}</span>
          </button>
        ))}
        <div className="kinds" role="group" aria-label="Add words">
          {KINDS.map(({ kind, name }) => (
            <button key={kind} onClick={() => add(kind)} aria-label={`Add: ${name}`}>
              <KindIcon kind={kind} />
              {name}
            </button>
          ))}
        </div>
        {panel.words.some((w) => w.hand || w.at || w.tip) && <button onClick={() => change(edit.tidyWords(panel.id))}>Place all words again</button>}
      </section>
      <section>
        <h3>Panel</h3>
        <div className="buttons">
          <button aria-pressed={swapping} onClick={() => onSwap(swapping ? null : panel.id)}>
            Swap with…
          </button>
          {page.panels.length < MOST_PANELS && (
            <>
              <button onClick={() => change(edit.splitPanel(panel.id, 'beside'))}>Split: side by side</button>
              <button onClick={() => change(edit.splitPanel(panel.id, 'below'))}>Split: one below</button>
            </>
          )}
          <button aria-pressed={panel.frame === 'bleed'} onClick={() => change(edit.changePanel(panel.id, { frame: panel.frame === 'bleed' ? 'line' : 'bleed' }))}>
            To the paper’s edge
          </button>
          <button
            onClick={() => {
              change(edit.removePanel(panel.id))
              choose({ kind: 'nothing' })
            }}
          >
            Remove panel
          </button>
        </div>
      </section>
    </>
  )
}

function PagePart({ comic, page }: { comic: Comic; page: Page }): ReactNode {
  const at = comic.pages.indexOf(page)
  const now = JSON.stringify(page.grid)
  const missing = page.panels.filter((p) => !p.picture)
  return (
    <>
      {missing.length > 0 && (
        <section>
          <h3>Pictures</h3>
          <DrawButton panels={missing} />
        </section>
      )}
      <section>
        <h3>Layout</h3>
        <div className="grids">
          {(LAYOUTS[page.panels.length] ?? []).map((g, i) => (
            <button key={i} aria-pressed={JSON.stringify(g) === now} aria-label={`Layout ${i + 1}`} onClick={() => change(edit.setGrid(page.id, g))}>
              <GridIcon grid={g} />
            </button>
          ))}
        </div>
        <p className="tip">Or drag the gaps between the panels.</p>
      </section>
      <section>
        <h3>Page</h3>
        <div className="buttons">
          <button
            onClick={() => {
              change(edit.addPage(page.id))
              turnTo(at + 1)
            }}
          >
            Add a page after this
          </button>
          <button
            disabled={at === 0}
            onClick={() => {
              change(edit.movePage(page.id, -1))
              turnTo(at - 1)
            }}
          >
            Move earlier
          </button>
          <button
            disabled={at === comic.pages.length - 1}
            onClick={() => {
              change(edit.movePage(page.id, 1))
              turnTo(at + 1)
            }}
          >
            Move later
          </button>
          <button
            disabled={comic.pages.length === 1}
            onClick={() => {
              change(edit.removePage(page.id))
              turnTo(Math.max(0, at - 1))
            }}
          >
            Remove page
          </button>
        </div>
      </section>
      <section>
        <h3>Lettering</h3>
        <div className="pick" role="group" aria-label="Lettering">
          <button aria-pressed={comic.capitals} onClick={() => change((c) => ({ ...c, capitals: true }))}>
            CAPITALS
          </button>
          <button aria-pressed={!comic.capitals} onClick={() => change((c) => ({ ...c, capitals: false }))}>
            Small letters
          </button>
        </div>
      </section>
      {comic.spent !== undefined && <p className="tip">This comic has cost about {dollars(comic.spent)} so far.</p>}
    </>
  )
}

function PersonPart({ person, comic }: { person: Person; comic: Comic }): ReactNode {
  usePictures()
  const url = person.picture ? pictureUrl(person.picture.id) : undefined
  const set = (patch: Partial<Person>, key: string): void => change(edit.changePerson(person.id, patch), key)
  return (
    <section className="person">
      <div className="portrait">{url ? <img src={url} alt={person.name} /> : <span aria-hidden="true">?</span>}</div>
      <div>
        <label>
          Name
          <input value={person.name} onChange={(e) => set({ name: e.target.value }, `name${person.id}`)} />
        </label>
        <label>
          Looks
          <textarea rows={4} value={person.looks} onChange={(e) => set({ looks: e.target.value }, `looks${person.id}`)} />
        </label>
        <JobLine id={person.id} />
        <div className="buttons">
          <DrawButton person={person} />
          <PictureButton
            onPicture={(f) =>
              void keepPicture(f).then(
                (picture) => change(edit.changePerson(person.id, { picture })),
                (e: unknown) => say(e instanceof Error ? e.message : 'This picture could not be read.', true),
              )
            }
          >
            My own picture
          </PictureButton>
          <button onClick={() => change(edit.removePerson(person.id))}>Remove {comic.people.length > 1 ? person.name : ''}</button>
        </div>
      </div>
    </section>
  )
}

const PeoplePart = ({ comic }: { comic: Comic }): ReactNode => (
  <>
    <section>
      <h3>Look</h3>
      <div className="looks small" role="group" aria-label="Look">
        {LOOKS.map((l) => (
          <button key={l.id} aria-pressed={comic.look === l.id} onClick={() => change((c) => ({ ...c, look: l.id }))}>
            <img src={`${import.meta.env.BASE_URL}looks/${l.id}.jpg`} alt="" />
            {l.name}
          </button>
        ))}
      </div>
    </section>
    {comic.people.map((p) => (
      <PersonPart key={p.id} person={p} comic={comic} />
    ))}
    <section>
      <button onClick={() => change(edit.addPerson({ id: newId(), name: 'New person', looks: '' }))}>Add a person</button>
    </section>
  </>
)

const titleOf = (chosen: Chosen, comic: Comic, page: Page): string => {
  if (chosen.kind === 'people') return 'People and look'
  if (chosen.kind === 'panel') return `Panel ${page.panels.findIndex((p) => p.id === chosen.id) + 1}`
  if (chosen.kind === 'words') return 'Words'
  return `Page ${comic.pages.indexOf(page) + 1}`
}

export function Inspector({ comic, page, onSwap, swapping }: { comic: Comic; page: Page; onSwap: (id: string | null) => void; swapping: boolean }): ReactNode {
  const chosen = useApp((a) => a.chosen)
  // On a phone the settings of the page itself stay folded until they are asked for.
  const [unfolded, setUnfolded] = useState(false)
  const box = useRef<HTMLElement>(null)
  const panel = chosen.kind === 'panel' ? page.panels.find((p) => p.id === chosen.id) : chosen.kind === 'words' ? page.panels.find((p) => p.id === chosen.panel) : undefined
  const words = chosen.kind === 'words' ? panel?.words.find((w) => w.id === chosen.id) : undefined
  const shown: Chosen = (chosen.kind === 'panel' && !panel) || (chosen.kind === 'words' && !words) ? { kind: 'nothing' } : chosen
  const what = JSON.stringify(shown)
  useEffect(() => {
    box.current?.scrollTo(0, 0)
    setUnfolded(false)
  }, [what])
  const open = shown.kind !== 'nothing' || unfolded
  return (
    <aside className={`inspector ${open ? 'open' : ''}`} ref={box}>
      <header>
        <h2>{titleOf(shown, comic, page)}</h2>
        {shown.kind === 'nothing' ? (
          <>
            <button className="sheetknob" onClick={() => setUnfolded(!unfolded)}>
              {open ? 'Close' : 'Layout'}
            </button>
            <button onClick={() => choose({ kind: 'people' })}>People and look</button>
          </>
        ) : (
          <button className="square" onClick={() => choose({ kind: 'nothing' })} aria-label="Close">
            <Close />
          </button>
        )}
      </header>
      {shown.kind === 'nothing' && <PagePart comic={comic} page={page} />}
      {shown.kind === 'panel' && panel && <PanelPart key={panel.id} comic={comic} page={page} panel={panel} onSwap={onSwap} swapping={swapping} />}
      {shown.kind === 'words' && panel && words && <WordsPart key={words.id} comic={comic} page={page} panel={panel} words={words} />}
      {shown.kind === 'people' && <PeoplePart comic={comic} />}
      {getApp().saving === 'failed' && <p className="bad">Nothing is being saved: this device has no room left.</p>}
    </aside>
  )
}
