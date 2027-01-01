import { toD } from '../comic/geometry.ts'
import type { Mark } from './marks.ts'
import type { Drawn } from './page.ts'

export type Images = Map<string, CanvasImageSource>

const paint = (c: CanvasRenderingContext2D, marks: Mark[], images: Images): void => {
  for (const m of marks) {
    switch (m.kind) {
      case 'group':
        paint(c, m.marks, images)
        break
      case 'picture': {
        const image = images.get(m.picture.id)
        if (!image) break
        c.save()
        if (m.clip) c.clip(new Path2D(toD(m.clip)))
        c.drawImage(image, m.box.x, m.box.y, m.box.w, m.box.h)
        c.restore()
        break
      }
      case 'path': {
        const path = new Path2D(toD(m.path))
        if (m.fill) {
          c.fillStyle = m.fill
          c.fill(path)
        }
        if (m.stroke) {
          c.strokeStyle = m.stroke
          c.lineWidth = m.width ?? 1
          c.setLineDash(m.dash ?? [])
          c.stroke(path)
        }
      }
    }
  }
}

/** Paints pages or strip pieces below each other on one canvas, `width` pixels wide. */
export const toCanvas = (pieces: Drawn[], width: number, images: Images): HTMLCanvasElement => {
  const k = width / pieces[0]!.width
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round(pieces.reduce((h, p) => h + p.height, 0) * k)
  const c = canvas.getContext('2d')!
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.imageSmoothingQuality = 'high'
  c.scale(k, k)
  for (const p of pieces) {
    paint(c, p.marks, images)
    c.translate(0, p.height)
  }
  return canvas
}

export const toBlob = (canvas: HTMLCanvasElement, type: 'image/jpeg' | 'image/png', quality = 0.9): Promise<Blob> =>
  new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('The picture is too large for this device.'))), type, quality))
