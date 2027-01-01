/** The colours of everything that is drawn by the program around the pictures. */
export type Ink = {
  line: string
  paper: string
  balloon: string
  caption: string
  sounds: string[]
  title: string
}

export type Look = {
  id: string
  name: string
  /** Handed to the picture model with every picture. */
  prompt: string
  ink: Ink
}

const INK: Ink = {
  line: '#000000',
  paper: '#ffffff',
  balloon: '#ffffff',
  caption: '#fff3c4',
  sounds: ['#ffd400', '#ff5a36', '#ffffff'],
  title: '#ffd400',
}

export const LOOKS: Look[] = [
  {
    id: 'glow',
    name: 'Ink and light',
    prompt:
      'Modern adventure comic for children. Dark ink outlines that swell and taper, deep rich colours, warm pools of light against blue shadow, soft gradients in the light, a fine paper grain.',
    ink: { ...INK, line: '#0b1228', paper: '#fdf9ef', balloon: '#fffdf6', caption: '#ffe9a3', sounds: ['#ffd24a', '#ff6b3d', '#fffdf6'], title: '#ffd24a' },
  },
  {
    id: 'ink',
    name: 'Ink and dots',
    prompt:
      'Classic adventure comic. Confident brush and ink outlines that swell and thin, flat clear colours, one layer of shadow shapes, halftone dots where the light falls off.',
    ink: INK,
  },
  {
    id: 'print',
    name: 'Three-colour print',
    prompt:
      'Screen print in three inks on cream paper: deep blue, warm yellow, coral red. Shapes instead of outlines, visible grain and halftone, light shown as bare paper.',
    ink: { ...INK, line: '#101d3c', paper: '#fdf8ea', balloon: '#fffdf4', caption: '#ffe9a3', sounds: ['#ffd24a', '#f2694c', '#fffdf4'], title: '#ffd24a' },
  },
  {
    id: 'pencil',
    name: 'Pencil and wash',
    prompt:
      'Picture-book drawing. Soft pencil line, loose transparent watercolour washes on rough paper, gentle warm light, white of the paper left open at the edges.',
    ink: { ...INK, line: '#2b2622', caption: '#f6ecd6', sounds: ['#f2835a', '#7cc8d6', '#f0b93a'], title: '#f0b93a' },
  },
  {
    id: 'mono',
    name: 'Black and white',
    prompt: 'Black and white comic page. Crisp black ink, solid blacks, grey screentone dots, strong contrast, no colour at all.',
    ink: { ...INK, caption: '#ffffff', sounds: ['#ffffff'], title: '#ffffff' },
  },
  {
    id: 'paper',
    name: 'Cut paper',
    prompt:
      'Layered cut-paper collage photographed from above. Coloured card with slightly uneven edges, soft real shadows between the layers, no outlines, simple bold shapes.',
    ink: { ...INK, caption: '#ffeccb', sounds: ['#ff7a45', '#ffd24a', '#ffffff'], title: '#ffd24a' },
  },
]

export const lookOf = (id: string): Look => LOOKS.find((l) => l.id === id) ?? LOOKS[0]!
