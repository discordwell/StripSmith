import type { Comic, Panel, Picture, Shot, Words } from '../src/comic/types.ts'
import drawn from './pictures.json' with { type: 'json' }

/** The sample comic. Story and words are written for StripSmith; the pictures come from art/ (build.mjs). */
type Draft = {
  shot: Shot
  people?: string[]
  scene: string
  words?: Omit<Words, 'id'>[]
  frame?: Panel['frame']
  /** The pictures are drawn larger than their panels. This much brings the panel to what it was drawn for. */
  zoom?: number
}

const pictures: { [id: string]: Picture } = drawn

const panel = (id: string, d: Draft): Panel => ({
  id,
  scene: d.scene,
  shot: d.shot,
  people: d.people ?? [],
  words: (d.words ?? []).map((w, i) => ({ id: `${id}-${i + 1}`, ...w })),
  ...(d.frame ? { frame: d.frame } : {}),
  ...(pictures[id] ? { picture: pictures[id], view: { x: 0.5, y: 0.5, zoom: d.zoom ?? 1.12 } } : {}),
  ...(pictures[`${id}-front`] ? { front: pictures[`${id}-front`]! } : {}),
})

const PIP = 'pip'
const GRANDAD = 'grandad'
const MOON = 'moon'
const CAPTAIN = 'captain'

const portrait = (id: string): { picture?: Picture } => (pictures[id] ? { picture: pictures[id] } : {})

export const moonOverboard = (story: string): Comic => ({
  id: 'moon-overboard',
  title: 'Moon Overboard',
  by: 'StripSmith',
  story,
  look: 'glow',
  capitals: true,
  cover: true,
  changed: 0,
  people: [
    { id: PIP, name: 'Pip', looks: 'About nine, small and sturdy. Brown skin, round face with freckles, dark brown bob with a straight fringe and an orange hair clip. Bright yellow raincoat to the knee, red rubber boots.', ...portrait(PIP) },
    { id: GRANDAD, name: 'Grandad', looks: 'Big and broad like a barrel. Brown skin, short white beard, bushy white brows, navy roll-neck jumper, grey trousers, orange woolly hat with a bobble. Left foot in white plaster, a brown slipper on the other.', ...portrait(GRANDAD) },
    { id: MOON, name: 'The moon', looks: 'A glowing pale yellow ball as tall as a grown man, a few soft craters, sleepy eyes, small mouth, round cheeks that go pink. No arms, no legs.', ...portrait(MOON) },
    { id: CAPTAIN, name: 'The captain', looks: 'A woman of about forty, tan skin, auburn hair in a bun, gold earrings. Dark blue cap with a gold anchor, dark blue double-breasted coat with gold stripes on the cuffs, red neckerchief.', ...portrait(CAPTAIN) },
  ],
  pages: [
    {
      id: 'p1',
      grid: 'panel',
      panels: [
        panel('c1', {
          shot: 'wide', people: [PIP, MOON], frame: 'bleed',
          scene: 'Cover. Pip stands in a small rowing boat on a wave and hauls on a rope. The rope goes to the huge glowing moon, half under water.',
          words: [{ kind: 'title', text: 'Moon Overboard', size: 0.86 }, { kind: 'caption', text: 'A StripSmith comic', at: { x: 0.5, y: 0.955 } }],
        }),
      ],
    },
    {
      id: 'p2',
      grid: { rows: [[500, 'panel'], [400, { cols: [[290, 'panel'], [592, 'panel']] }], [456, { cols: [[520, 'panel'], [362, 'panel']] }]] },
      panels: [
        panel('2a', { shot: 'wide', scene: 'The lighthouse on its rock in a storm, its beam on. Rain, breaking waves.', words: [{ kind: 'caption', text: 'The worst night of the year. Ten past nine.' }] }),
        panel('2b', { shot: 'close', scene: 'The big lamp at the moment it bursts out.', words: [{ kind: 'sound', text: 'Pop!', size: 1.35, at: { x: 0.5, y: 0.2 }, turn: -9, colour: '#ffd24a' }] }),
        panel('2c', { shot: 'wide', scene: 'The same lighthouse, all dark. Only a small warm kitchen window.', words: [{ kind: 'caption', text: 'And that was that.' }] }),
        panel('2d', { shot: 'middle', people: [GRANDAD, PIP], scene: 'The kitchen. Grandad sits with his plaster foot up and looks at the ceiling. Pip pulls on a boot.', words: [{ kind: 'speech', who: GRANDAD, text: 'Two hundred and twelve steps. And me with *one foot.*' }, { kind: 'speech', who: PIP, text: 'I’ll go!' }] }),
        panel('2e', { shot: 'close', people: [GRANDAD], scene: 'Grandad, serious. Behind him in the round window the black sea.', words: [{ kind: 'speech', who: GRANDAD, text: 'The night ferry comes at twelve, Pip.' }, { kind: 'speech', who: GRANDAD, text: 'Straight past the *rocks.*' }] }),
      ],
    },
    {
      id: 'p3',
      grid: { cols: [[300, 'panel'], [586, { rows: [[440, 'panel'], [440, 'panel'], [476, 'panel']] }]] },
      panels: [
        panel('3a', { shot: 'wide', people: [PIP], scene: 'The spiral stairs seen from the side. Pip, tiny, near the top with a lantern.', words: [{ kind: 'whisper', who: PIP, text: 'Two hundred and ten… two hundred and eleven…' }] }),
        panel('3b', { shot: 'middle', people: [PIP], scene: 'The lamp room. Pip holds up the lantern to the big dead lamp.', words: [{ kind: 'speech', who: PIP, text: 'Oh. That is one *dead* lamp.' }] }),
        panel('3c', { shot: 'middle', people: [PIP], scene: 'Pip from behind. She looks out at the clouds. In them a round empty hole.', words: [{ kind: 'thought', who: PIP, text: 'No moon, either?' }] }),
        panel('3d', { shot: 'close', people: [PIP], scene: 'Pip looks down, eyes wide. Warm yellow light from below on her face.', words: [{ kind: 'speech', who: PIP, text: '…Wait.' }] }),
      ],
    },
    {
      id: 'p4',
      grid: 'panel',
      panels: [
        panel('4a', { shot: 'wide', people: [], frame: 'bleed', scene: 'An enormous dark sea from high above. In it, small and round, the glowing moon, half under water. Top right the lighthouse with Pip on the gallery.', words: [{ kind: 'caption', text: 'Something had fallen into the sea.' }, { kind: 'caption', text: 'And it was still switched on.' }] }),
      ],
    },
    {
      id: 'p5',
      grid: { rows: [[420, 'panel'], [440, { cols: [[1, 'panel'], [1, 'panel']] }], [496, { cols: [[1, 'panel'], [1, 'panel'], [1, 'panel']] }]] },
      panels: [
        panel('5a', { shot: 'wide', people: [PIP], scene: 'Pip in the rowing boat climbs the front of a huge wave. A glow behind the top of the wave.', words: [{ kind: 'shout', who: PIP, text: 'Hellooo?' }] }),
        panel('5b', { shot: 'middle', people: [MOON], scene: 'The moon comes up beside the boat, cheeks full of water.', words: [{ kind: 'sound', text: 'Glub', size: 1.1, at: { x: 0.3, y: 0.24 }, turn: -8, colour: '#8fe0e6' }] }),
        panel('5c', { shot: 'middle', people: [PIP, MOON], scene: 'Pip leans out of the boat, nose to nose with the moon. The moon looks away with pink cheeks.', words: [{ kind: 'speech', who: PIP, text: 'You’re the *moon!*' }, { kind: 'whisper', who: MOON, text: 'Please don’t tell anyone.' }] }),
        panel('5d', { shot: 'close', people: [MOON], scene: 'The moon alone, eyes cast down.', words: [{ kind: 'speech', who: MOON, text: 'I leaned over to look at the waves.', at: { x: 0.42, y: 0.13 } }, { kind: 'speech', who: MOON, text: 'I leaned *too far.*', at: { x: 0.66, y: 0.31 } }] }),
        panel('5e', { shot: 'close', people: [PIP], scene: 'Pip, hand on her chin, thinks and looks at the moon.', words: [{ kind: 'speech', who: PIP, text: 'Do you still work when you’re wet?' }] }),
        panel('5f', { shot: 'middle', people: [PIP, MOON], scene: 'The moon puffed up and offended. Pip, small, grins and holds up a rope.', words: [{ kind: 'shout', who: MOON, text: 'I’m the moon!' }, { kind: 'speech', who: PIP, text: 'Good. I have a job for you.' }] }),
      ],
    },
    {
      id: 'p6',
      grid: { rows: [[330, 'panel'], [450, { cols: [[490, 'panel'], [396, 'panel']], tilt: 0.045 }], [290, 'panel'], [290, 'panel']], tilt: 0.014 },
      panels: [
        panel('6a', { shot: 'wide', people: [PIP, MOON], scene: 'Pip rows with all her strength, the rope is tight, the moon surfs behind her.', words: [{ kind: 'speech', who: PIP, text: 'You’re lighter than you look.' }, { kind: 'speech', who: MOON, text: 'I’m mostly shine.' }] }),
        panel('6b', { shot: 'middle', people: [PIP, MOON], scene: 'The moon is stuck in the lighthouse door. Pip pushes with her back.', words: [{ kind: 'shout', who: PIP, text: 'Breathe in!', at: { x: 0.24, y: 0.1 } }, { kind: 'speech', who: MOON, text: 'I don’t breathe!', at: { x: 0.68, y: 0.15 } }, { kind: 'speech', who: PIP, text: 'Then think *thin!*', at: { x: 0.1, y: 0.5 } }] }),
        panel('6c', { shot: 'wide', people: [], scene: 'The spiral stairs from above. The moon goes up bump by bump, Pip pushes from below.', words: [{ kind: 'sound', text: 'Bump', size: 1.25, at: { x: 0.74, y: 0.84 }, turn: -14, colour: '#ffd24a' }, { kind: 'sound', text: 'Bump', size: 1.35, at: { x: 0.86, y: 0.55 }, turn: 9, colour: '#ffd24a' }, { kind: 'sound', text: 'Bump', size: 1.45, at: { x: 0.8, y: 0.22 }, turn: -10, colour: '#ffd24a' }] }),
        panel('6d', { shot: 'wide', people: [], scene: 'The ferry, big and close, all small lit windows, comes out of the dark. Rocks with foam.', words: [{ kind: 'sound', text: 'Bwooom', size: 1.5, at: { x: 0.6, y: 0.22 }, turn: -5, colour: '#ffd24a' }] }),
        panel('6e', { shot: 'middle', people: [MOON, PIP], scene: 'The lamp room. The moon sits where the lamp was. Pip points out of the window.', words: [{ kind: 'speech', who: MOON, text: 'I usually do the whole sky.', at: { x: 0.455, y: 0.17 } }, { kind: 'speech', who: PIP, text: 'Tonight, just do *that bit.*', at: { x: 0.76, y: 0.2 } }] }),
      ],
    },
    {
      id: 'p7',
      grid: { rows: [[936, 'panel'], [442, { cols: [[420, 'panel'], [466, 'panel']] }]] },
      panels: [
        panel('7a', { shot: 'wide', people: [], frame: 'bleed', scene: 'The lighthouse with the moon in the lamp room, a mighty beam across the sea. The ferry turns away from the rocks.', words: [{ kind: 'caption', text: 'So the moon did that bit.' }] }),
        panel('7b', { shot: 'close', people: [CAPTAIN], scene: 'The captain at the wheel, yellow light on her face, half a smile.', words: [{ kind: 'speech', who: CAPTAIN, text: 'Nice bright lamp tonight.' }] }),
        panel('7c', { shot: 'middle', people: [MOON, PIP], scene: 'The moon and Pip lean against each other, worn out.', words: [{ kind: 'speech', who: MOON, text: 'I think I’m *empty.*', at: { x: 0.29, y: 0.13 } }, { kind: 'speech', who: PIP, text: 'Cocoa?', at: { x: 0.78, y: 0.2 } }] }),
      ],
    },
    {
      id: 'p8',
      grid: { rows: [[470, 'panel'], [300, 'panel'], [586, 'panel']] },
      panels: [
        panel('8a', { shot: 'middle', people: [GRANDAD, MOON, PIP], scene: 'The kitchen. Grandad puts his orange hat on the moon. The moon is wrapped in a towel, a mug in front of it.', words: [{ kind: 'speech', who: GRANDAD, text: 'Take it. You’ll catch cold up there.' }, { kind: 'speech', who: PIP, text: 'How *do* you get back up?' }] }),
        panel('8b', { shot: 'close', people: [PIP, MOON], scene: 'Pip looks up at the moon. The moon wears the hat.', words: [{ kind: 'speech', who: MOON, text: 'Up is easy. It’s the *leaning* I have to watch.', size: 0.94, at: { x: 0.455, y: 0.4 } }] }),
        panel('8c', { shot: 'wide', people: [], frame: 'bleed', scene: 'Next night. Calm sea, stars. The full moon high up, with the orange woolly hat on. Pip waves from the gallery.', words: [{ kind: 'caption', text: 'The new lamp came on Tuesday.' }, { kind: 'caption', text: 'Grandad never did get his hat back.' }] }),
      ],
    },
  ],
})
