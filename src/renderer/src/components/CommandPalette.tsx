import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Columns2,
  Eye,
  FilePlus2,
  FileText,
  Maximize2,
  Pencil,
  Search
} from 'lucide-react'
import type { Note } from '../../../shared/types'
import { cn } from '../lib/utils'
import { formatRelativeTime } from '../utils/format'
import type { EditorViewMode } from './EditorPane'

interface CommandPaletteProps {
  open: boolean
  notes: Note[]
  onClose: () => void
  onSelectNote: (id: string) => void
  onCreateNote: () => void
  onChangeViewMode: (mode: EditorViewMode) => void
  onToggleZenMode: () => void
}

interface CommandItem {
  id: string
  group: 'Notes' | 'Actions'
  label: string
  meta?: string
  icon: typeof FileText
  onSelect: () => void
}

export function CommandPalette({
  open,
  notes,
  onClose,
  onSelectNote,
  onCreateNote,
  onChangeViewMode,
  onToggleZenMode
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
    }
  }, [open])

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase()

    const allActions: CommandItem[] = [
      {
        id: 'action:new-note',
        group: 'Actions',
        label: 'New Note',
        meta: 'Ctrl+N',
        icon: FilePlus2,
        onSelect: () => {
          onCreateNote()
          onClose()
        }
      },
      {
        id: 'action:view-split',
        group: 'Actions',
        label: 'Switch to Split View',
        meta: 'Ctrl+Shift+S',
        icon: Columns2,
        onSelect: () => {
          onChangeViewMode('split')
          onClose()
        }
      },
      {
        id: 'action:view-editor',
        group: 'Actions',
        label: 'Switch to Editor Only',
        meta: 'Ctrl+E',
        icon: Pencil,
        onSelect: () => {
          onChangeViewMode('editor')
          onClose()
        }
      },
      {
        id: 'action:view-preview',
        group: 'Actions',
        label: 'Switch to Preview Only',
        meta: 'Ctrl+P',
        icon: Eye,
        onSelect: () => {
          onChangeViewMode('preview')
          onClose()
        }
      },
      {
        id: 'action:zen',
        group: 'Actions',
        label: 'Toggle Focus Mode',
        meta: 'Ctrl+Shift+D',
        icon: Maximize2,
        onSelect: () => {
          onToggleZenMode()
          onClose()
        }
      }
    ]
    const actionItems = allActions.filter(
      (a) => !q || a.label.toLowerCase().includes(q)
    )

    const noteItems: CommandItem[] = notes
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q)
      )
      .slice(0, 8)
      .map((n) => ({
        id: `note:${n.id}`,
        group: 'Notes',
        label: n.title.trim() || 'Untitled Note',
        meta: formatRelativeTime(n.updatedAt),
        icon: FileText,
        onSelect: () => {
          onSelectNote(n.id)
          onClose()
        }
      }))

    return [...noteItems, ...actionItems]
  }, [notes, query, onClose, onSelectNote, onCreateNote, onChangeViewMode, onToggleZenMode])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-cmd-index="${activeIndex}"]`
    )
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  useEffect(() => {
    if (!open) return

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((i) =>
          items.length ? (i - 1 + items.length) % items.length : 0
        )
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault()
        items[activeIndex].onSelect()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, items, activeIndex, onClose])

  if (!open) return null

  return (
    <div
      className="animate-fade fixed inset-0 z-50 flex items-start justify-center bg-black/55 pt-[14vh] backdrop-blur-xs select-none"
      onMouseDown={onClose}
    >
      <div
        style={{ boxShadow: 'var(--shadow-popover)' }}
        className="animate-pop w-full max-w-lg overflow-hidden rounded-xl border border-[var(--border-pill)] bg-[var(--surface-popover)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--on-surface-subtle)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a note or run a command…"
            className="w-full bg-transparent text-[13.5px] text-[var(--on-surface)] placeholder:text-[var(--on-surface-subtle)] focus:outline-none"
          />
          <kbd className="kbd">ESC</kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-80 overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--on-surface-subtle)]">
              No matching notes or commands.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon
              const isActive = idx === activeIndex
              const prevGroup = idx > 0 ? items[idx - 1].group : null
              const showGroupHeader = item.group !== prevGroup

              return (
                <div key={item.id}>
                  {showGroupHeader && (
                    <div className="px-2.5 pt-2 pb-1 text-[10px] font-semibold tracking-[0.06em] text-[var(--on-surface-subtle)] uppercase">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    data-cmd-index={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                      isActive
                        ? 'bg-[var(--surface-active)] text-[var(--on-surface)]'
                        : 'text-[var(--on-surface-body)] hover:bg-[var(--surface-elevated)]'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={cn(
                          'h-3.5 w-3.5 shrink-0 transition-colors',
                          isActive
                            ? 'text-[var(--accent-blue)]'
                            : 'text-[var(--on-surface-muted)]'
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.meta && (
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--on-surface-subtle)]">
                        {item.meta}
                      </span>
                    )}
                  </button>
                </div>
              )
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--surface-sidebar)] px-3.5 py-2 text-[11px] text-[var(--on-surface-subtle)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="kbd">↑</kbd>
              <kbd className="kbd">↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="kbd">↵</kbd>
              Select
            </span>
          </div>
          <span className="font-mono text-[10.5px] font-medium text-[var(--on-surface-subtle)]">
            QuillMark
          </span>
        </div>
      </div>
    </div>
  )
}
