// Adapted from Magic UI's Shine Border registry item.
import type { CSSProperties } from 'react'

interface ShineBorderProps {
  borderWidth?: number
  duration?: number
  shineColor: string | string[]
}

export function ShineBorder({ borderWidth = 1, duration = 14, shineColor }: ShineBorderProps) {
  const colors = Array.isArray(shineColor) ? shineColor.join(', ') : shineColor
  return (
    <div
      aria-hidden="true"
      className="fic-shine-border"
      style={
        {
          '--fic-shine-duration': `${duration}s`,
          padding: `${borderWidth}px`,
          backgroundImage: `radial-gradient(transparent, transparent, ${colors}, transparent, transparent)`,
        } as CSSProperties
      }
    />
  )
}
