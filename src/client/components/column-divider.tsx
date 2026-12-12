import { useRef, useState } from 'react'

export function useColumnWidth(key: string, defaultWidth: number, min: number, max: number) {
  const storageKey = `dsh-fiction:column:${key}`
  const [width, setWidth] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved !== null) {
        const value = Number(saved)
        if (Number.isFinite(value) && value >= min && value <= max) return value
      }
    } catch {
      // The embedded panel can run with storage disabled.
    }
    return defaultWidth
  })

  const save = (value: number) => {
    setWidth(value)
    try {
      localStorage.setItem(storageKey, String(value))
    } catch {
      // Keep the adjustment for the current mount.
    }
  }

  return { width, setWidth, save, defaultWidth, min, max }
}

export function ColumnDivider({
  column,
  label,
  placement = 'left',
  maxFraction = 1,
  variant,
}: {
  column: ReturnType<typeof useColumnWidth>
  label: string
  placement?: 'left' | 'right'
  maxFraction?: number
  variant: 'rail' | 'list' | 'aside'
}) {
  const drag = useRef<{ pointer: number; x: number; width: number; next?: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const direction = placement === 'left' ? 1 : -1

  const measure = (handle: HTMLDivElement) => {
    const pane = placement === 'left' ? handle.previousElementSibling : handle.nextElementSibling
    return pane?.getBoundingClientRect().width ?? column.width
  }
  const clamp = (handle: HTMLDivElement, value: number) => {
    const available = (handle.parentElement?.clientWidth ?? column.max) * maxFraction
    return Math.round(Math.max(column.min, Math.min(column.max, available, value)))
  }

  return (
    <div
      className={`fic-column-divider fic-column-divider-${variant}${dragging ? ' is-dragging' : ''}`}
      role="separator"
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={column.min}
      aria-valuemax={column.max}
      aria-valuenow={column.width}
      title="左右拖动调整宽度，双击恢复默认"
      tabIndex={0}
      onPointerDown={(event) => {
        if (event.button !== 0 || drag.current) return
        event.preventDefault()
        const handle = event.currentTarget
        handle.focus({ preventScroll: true })
        handle.setPointerCapture(event.pointerId)
        drag.current = { pointer: event.pointerId, x: event.clientX, width: measure(handle) }
        setDragging(true)
      }}
      onPointerMove={(event) => {
        const current = drag.current
        if (!current || current.pointer !== event.pointerId) return
        if (event.clientX === current.x && current.next === undefined) return
        current.next = clamp(event.currentTarget, current.width + (event.clientX - current.x) * direction)
        column.setWidth(current.next)
      }}
      onLostPointerCapture={(event) => {
        const current = drag.current
        if (!current || current.pointer !== event.pointerId) return
        drag.current = null
        setDragging(false)
        if (current.next !== undefined) column.save(current.next)
      }}
      onDoubleClick={() => column.save(column.defaultWidth)}
      onKeyDown={(event) => {
        const handle = event.currentTarget
        const step = event.shiftKey ? 40 : 12
        const width = measure(handle)
        const values: Record<string, number> = {
          ArrowLeft: width - step * direction,
          ArrowRight: width + step * direction,
          Home: column.min,
          End: column.max,
        }
        const value = values[event.key]
        if (typeof value !== 'number') return
        event.preventDefault()
        column.save(clamp(handle, value))
      }}
    />
  )
}
