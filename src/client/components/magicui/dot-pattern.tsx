// Static Dot Pattern adapted from Magic UI. SVG pattern tiles resize with their container.
import { useId } from 'react'

export function DotPattern({
  width = 18,
  height = 18,
  radius = 1,
}: {
  width?: number
  height?: number
  radius?: number
}) {
  const id = `fiction-dots-${useId()}`
  return (
    <svg className="fic-dot-pattern" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width={width} height={height} patternUnits="userSpaceOnUse">
          <circle cx={width / 2} cy={height / 2} r={radius} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}
