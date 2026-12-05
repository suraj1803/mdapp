import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface PopoverSelectOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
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
  const containerRef = useRef<HTMLDivElement>(null)

  const selected = options.find((opt) => opt.value === value)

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
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-800/90 bg-zinc-900/60 px-2 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800/80 focus-visible:ring-1 focus-visible:ring-zinc-500 focus-visible:outline-none cursor-pointer',
          open && 'border-zinc-700 bg-zinc-800/90'
        )}
      >
        {selected?.icon ?? triggerIcon}
        <span className="max-w-32 truncate">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className="h-3 w-3 text-zinc-500" />
      </button>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-1.5 min-w-44 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/95 p-1 shadow-xl backdrop-blur-md">
          {options.map((opt) => {
            const isSelected = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-zinc-800/90 font-medium text-zinc-50'
                    : 'text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100'
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {opt.icon}
                  <span className="truncate">{opt.label}</span>
                </span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-zinc-200" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
