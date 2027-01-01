import { memo, useId, type ReactNode } from 'react'
import { toD } from '../comic/geometry.ts'
import type { Mark } from '../render/marks.ts'
import { pictureUrl } from '../store/pictures.ts'

/** Paints marks on the screen. `version` changes when more pictures have been read. */
export const Marks = memo(function Marks({ marks, names }: { marks: Mark[]; version?: number; /** With names, every panel and balloon can be reached with the keyboard. */ names?: Map<string, string> }): ReactNode {
  const id = useId()
  let clips = 0
  const one = (m: Mark, key: number): ReactNode => {
    switch (m.kind) {
      case 'group':
        return (
          <g key={key} data-of={m.of} data-id={m.id} {...(names ? { tabIndex: 0, role: 'button', 'aria-label': names.get(m.id) ?? '' } : {})}>
            {m.marks.map(one)}
          </g>
        )
      case 'path':
        return (
          <path
            key={key}
            d={toD(m.path)}
            fill={m.fill ?? 'none'}
            {...(m.stroke ? { stroke: m.stroke, strokeWidth: m.width, strokeLinejoin: 'round', strokeLinecap: 'round' } : {})}
            {...(m.dash ? { strokeDasharray: m.dash.join(' ') } : {})}
          />
        )
      case 'picture': {
        const url = pictureUrl(m.picture.id)
        if (!url) return null
        const image = <image href={url} x={m.box.x} y={m.box.y} width={m.box.w} height={m.box.h} preserveAspectRatio="none" />
        if (!m.clip) return <g key={key}>{image}</g>
        const clip = `${id}${clips++}`
        return (
          <g key={key}>
            <clipPath id={clip}>
              <path d={toD(m.clip)} />
            </clipPath>
            <g clipPath={`url(#${clip})`}>{image}</g>
          </g>
        )
      }
    }
  }
  return <>{marks.map(one)}</>
})
