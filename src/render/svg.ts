import { toD } from '../comic/geometry.ts'
import type { Mark } from './marks.ts'
import type { Drawn } from './page.ts'

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** A page as SVG text. `href` turns a picture id into an address. */
export const toSvg = (d: Drawn, href: (id: string) => string): string => {
  let clips = 0
  const one = (m: Mark): string => {
    switch (m.kind) {
      case 'group':
        return `<g>${m.marks.map(one).join('')}</g>`
      case 'path':
        return `<path d="${toD(m.path)}" fill="${m.fill ?? 'none'}"${m.stroke ? ` stroke="${m.stroke}" stroke-width="${m.width ?? 1}" stroke-linejoin="round" stroke-linecap="round"` : ''}${m.dash ? ` stroke-dasharray="${m.dash.join(' ')}"` : ''}/>`
      case 'picture': {
        const { x, y, w, h } = m.box
        const image = `<image href="${esc(href(m.picture.id))}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"`
        if (!m.clip) return `${image}/>`
        const id = `c${clips++}`
        return `<clipPath id="${id}"><path d="${toD(m.clip)}"/></clipPath><g clip-path="url(#${id})">${image}/></g>`
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.width} ${d.height}">${d.marks.map(one).join('')}</svg>`
}
