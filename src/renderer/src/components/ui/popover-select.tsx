import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface PopoverSelectOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
  shortcut?: string
}

interface PopoverSelectProps<T extends string> {
  value: T
  options: PopoverSelectOption<T>[]
  onChange: (value: T) => void
  triggerIcon?: ReactNode
  placeholder?: string
  className?: string
}

export function PopoverSelect<T extends string>({
  value,
  options,
  onChange,
  triggerIcon,
  placeholder = 'Select...',
  className
}: PopoverSelectProps<T>) {
  const [open, setOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const selected = options.find((opt) => opt.value === value)

  useEffect(() => {
    if (!open) return
    const currentIdx = options.findIndex((opt) => opt.value === value)
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0)
  }, [open, options, value])

  useEffect(() => {
    if (!open) return

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setHighlightedIndex((i) => (options.length ? (i + 1) % options.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlightedIndex((i) =>
          options.length ? (i - 1 + options.length) % options.length : 0
        )
      } else if (e.key === 'Enter' && options[highlightedIndex]) {
        e.preventDefault()
        onChange(options[highlightedIndex].value)
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, options, highlightedIndex, onChange])

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-[12px] font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none',
          open
            ? 'border border-[var(--accent-blue)]/55 bg-[var(--surface-active)]'
            : 'border border-transparent'
        )}
      >
        {selected?.icon ?? triggerIcon}
        <span className="max-w-32 truncate pt-[0.5px] leading-none">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'h-3 w-3 text-[var(--on-surface-subtle)] transition-transform duration-150',
            open && 'rotate-180 text-[var(--on-surface)]'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          style={{ boxShadow: 'var(--shadow-popover)' }}
          className="animate-pop absolute top-full left-0 z-50 mt-1.5 min-w-44 overflow-hidden rounded-lg border border-[var(--border-pill)] bg-[var(--surface-popover)] p-1 backdrop-blur-md"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value
            const isHighlighted = idx === highlightedIndex
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-left text-[12px] transition-colors',
                  isSelected
                    ? 'bg-[var(--surface-active)] font-medium text-[var(--on-surface)]'
                    : isHighlighted
                      ? 'bg-[var(--surface-elevated)] text-[var(--on-surface)]'
                      : 'text-[var(--on-surface-body)] hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]'
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {opt.icon ?? <span className="h-3.5 w-3.5 shrink-0" />}
                  <span className="truncate">{opt.label}</span>
                </span>
                {opt.shortcut ? (
                  <span className="shrink-0 font-mono text-[10px] text-[var(--on-surface-subtle)]">
                    {opt.shortcut}
                  </span>
                ) : isSelected ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-blue)]" />
                ) : null}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
