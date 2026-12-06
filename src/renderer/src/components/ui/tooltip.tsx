import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/utils'

interface TooltipProps {
  label: string
  shortcut?: string
  children: ReactNode
}

export function Tooltip({ label, shortcut, children }: TooltipProps) {
  const triggerRef = useRef<HTMLSpanElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState<{
    x: number
    y: number
    arrowOffset: number
    placement: 'bottom' | 'top'
  }>({
    x: 0,
    y: 0,
    arrowOffset: 0,
    placement: 'bottom'
  })

  function updatePosition() {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const margin = 12
    const estimatedHalfWidth = shortcut ? 72 : 64
    const clampedX = Math.min(
      window.innerWidth - margin - estimatedHalfWidth,
      Math.max(margin + estimatedHalfWidth, centerX)
    )
    // Auto-flip above when trigger sits near the bottom edge of the window
    const estimatedHeight = shortcut ? 72 : 54
    const placement: 'bottom' | 'top' =
      rect.bottom + estimatedHeight > window.innerHeight ? 'top' : 'bottom'

    setPos({
      x: clampedX,
      y: placement === 'bottom' ? rect.bottom + 8 : rect.top - 8,
      arrowOffset: centerX - clampedX,
      placement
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
              transform:
                pos.placement === 'bottom'
                  ? 'translateX(-50%)'
                  : 'translate(-50%, -100%)'
            }}
            className="pointer-events-none fixed z-[100]"
          >
            <div
              style={{ boxShadow: 'var(--shadow-popover)' }}
              className="animate-tooltip relative flex flex-col items-center gap-1 rounded-lg border border-[var(--border-pill)] bg-[var(--surface-popover)] px-2.5 py-1.5 text-center whitespace-nowrap"
            >
              {/* Pointer caret (flips between top and bottom automatically) */}
              <span
                style={{
                  transform: `translateX(${pos.arrowOffset}px) rotate(45deg)`
                }}
                className={cn(
                  'absolute left-1/2 -ml-[4px] h-2 w-2 bg-[var(--surface-popover)]',
                  pos.placement === 'bottom'
                    ? '-top-[5px] border-t border-l border-[var(--border-pill)]'
                    : '-bottom-[5px] border-r border-b border-[var(--border-pill)]'
                )}
              />

              <span className="text-[11.5px] leading-tight font-medium text-[var(--on-surface)]">
                {label}
              </span>

              {shortcut && (
                <kbd className="rounded border border-[var(--border-pill)] bg-[var(--surface-input)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--on-surface-muted)]">
                  {shortcut}
                </kbd>
              )}
            </div>
          </div>,
          document.body
        )}
    </span>
  )
}
