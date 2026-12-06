import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/utils'

interface ResizeHandleProps {
  onResize: (deltaX: number) => void
  onReset?: () => void
  onDraggingChange?: (dragging: boolean) => void
  className?: string
}

export function ResizeHandle({
  onResize,
  onReset,
  onDraggingChange,
  className
}: ResizeHandleProps) {
  const [dragging, setDragging] = useState(false)
  const lastXRef = useRef(0)
  const onResizeRef = useRef(onResize)
  onResizeRef.current = onResize
  const onDraggingChangeRef = useRef(onDraggingChange)
  onDraggingChangeRef.current = onDraggingChange

  useEffect(() => {
    onDraggingChangeRef.current?.(dragging)
  }, [dragging])

  useEffect(() => {
    if (!dragging) return

    function handleMouseMove(e: MouseEvent) {
      const delta = e.clientX - lastXRef.current
      if (delta !== 0) {
        lastXRef.current = e.clientX
        onResizeRef.current(delta)
      }
    }

    function handleMouseUp() {
      setDragging(false)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [dragging])

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      onDoubleClick={onReset}
      onMouseDown={(e) => {
        e.preventDefault()
        lastXRef.current = e.clientX
        setDragging(true)
      }}
      title="Drag to resize (double-click to reset)"
      className={cn(
        'group relative z-20 w-px shrink-0 cursor-col-resize bg-[var(--border-hairline)] transition-colors duration-150',
        dragging && 'bg-[var(--accent-blue)]',
        className
      )}
    >
      {/* Wider invisible hit area + subtle delayed highlight bar on hover */}
      <div
        className={cn(
          'absolute inset-y-0 -right-[3px] -left-[3px] transition-colors duration-150',
          dragging
            ? 'bg-[var(--accent-blue)]/25'
            : 'group-hover:bg-[var(--accent-blue)]/20 group-hover:delay-75'
        )}
      />
    </div>
  )
}
