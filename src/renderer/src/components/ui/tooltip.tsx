import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface TooltipProps {
  label: string
  shortcut?: string
  children: ReactNode
}

export function Tooltip({ label, shortcut, children }: TooltipProps) {
  const triggerRef = useRef<HTMLSpanElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number; arrowOffset: number }>({
    x: 0,
    y: 0,
    arrowOffset: 0
  })

  function updatePosition() {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const margin = 12
    const estimatedHalfWidth = 64
    const clampedX = Math.min(
      window.innerWidth - margin - estimatedHalfWidth,
      Math.max(margin + estimatedHalfWidth, centerX)
    )
    setPos({
      x: clampedX,
      y: rect.bottom + 8,
      arrowOffset: centerX - clampedX
    })
  }

  function handleMouseEnter() {
    updatePosition()
    timerRef.current = setTimeout(() => {
      updatePosition()
      setVisible(true)
    }, 180)
  }

  function handleMouseLeave() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setVisible(false)
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  return (
    <span
      ref={triggerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseDown={handleMouseLeave}
      className="inline-flex"
    >
      {children}

      {visible &&
        createPortal(
          <div
            role="tooltip"
            style={{
              left: pos.x,
              top: pos.y,
              transform: 'translateX(-50%)'
            }}
            className="pointer-events-none fixed z-[100] flex flex-col items-center gap-1 rounded-lg border border-[var(--border-pill)] bg-[var(--surface-popover)] px-3 py-1.5 text-center whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
          >
            {/* Top pointer caret */}
            <span
              style={{ transform: `translateX(${pos.arrowOffset}px) rotate(45deg)` }}
              className="absolute -top-[5px] left-1/2 -ml-[4px] h-2 w-2 border-t border-l border-[var(--border-pill)] bg-[var(--surface-popover)]"
            />

            <span className="text-[11.5px] leading-tight font-medium text-[var(--on-surface)]">
              {label}
            </span>

            {shortcut && (
              <kbd className="rounded border border-[var(--border-pill)] bg-[var(--surface-input)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--on-surface-muted)]">
                {shortcut}
              </kbd>
            )}
          </div>,
          document.body
        )}
    </span>
  )
}
