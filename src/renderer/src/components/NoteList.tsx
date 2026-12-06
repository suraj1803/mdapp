import {
  ArrowUpDown,
  Bookmark,
  ClipboardCheck,
  PanelLeft,
  Search,
  SquarePen,
  Trash2,
  X
} from 'lucide-react'
import type { Note } from '../../../shared/types'
import { cn } from '../lib/utils'
import {
  extractExcerpt,
  formatRelativeTime,
  getChecklistProgress
} from '../utils/format'
import { getTagColor } from '../utils/colors'
import { StatusIcon } from './EditorPane'
import { PopoverSelect, type PopoverSelectOption } from './ui/popover-select'
import { Tooltip } from './ui/tooltip'

export type NoteSortOrder = 'updated' | 'created' | 'title'

const SORT_OPTIONS: PopoverSelectOption<NoteSortOrder>[] = [
  { value: 'updated', label: 'Date Updated' },
  { value: 'created', label: 'Date Created' },
  { value: 'title', label: 'Title A–Z' }
]

interface NoteListProps {
  width: number
  notes: Note[]
  selectedNoteId: string | null
  sectionTitle: string
  searchInput: string
  sortOrder: NoteSortOrder
  sidebarOpen: boolean
  isTrashView?: boolean
  onToggleSidebar: () => void
  onSearchChange: (value: string) => void
  onChangeSort: (order: NoteSortOrder) => void
  onSelectNote: (id: string) => void
  onNoteContextMenu: (note: Note) => Promise<void>
  onCreateNote: () => void
  onEmptyTrash?: () => Promise<void>
}

export function NoteList({
  width,
  notes,
  selectedNoteId,
  sectionTitle,
  searchInput,
  sortOrder,
  sidebarOpen,
  isTrashView = false,
  onToggleSidebar,
  onSearchChange,
  onChangeSort,
  onSelectNote,
  onNoteContextMenu,
  onCreateNote,
  onEmptyTrash
}: NoteListProps) {
  return (
    <section
      aria-label="Note list"
      style={{ width }}
      className="flex h-full shrink-0 flex-col bg-[var(--surface-list)]"
    >
      {/* Top Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-2.5">
        <Tooltip label={sidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}>
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
          >
            <PanelLeft className="h-[18px] w-[18px]" />
          </button>
        </Tooltip>

        <span className="truncate px-2 text-[13px] font-semibold tracking-tight text-[var(--on-surface)]">
          {sectionTitle}
        </span>

        {isTrashView ? (
          <Tooltip label="Empty Trash">
            <button
              type="button"
              disabled={notes.length === 0}
              onClick={() => void onEmptyTrash?.()}
              aria-label="Empty Trash"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--accent-red)]/15 hover:text-[var(--accent-red)] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[var(--on-surface-muted)]"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          </Tooltip>
        ) : (
          <Tooltip label="New Note">
            <button
              type="button"
              onClick={onCreateNote}
              aria-label="New note"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
            >
              <SquarePen className="h-[18px] w-[18px]" />
            </button>
          </Tooltip>
        )}
      </div>

      {/* Filter Input + Sort Selector */}
      <div className="border-b border-[var(--border-hairline)] p-2.5">
        <div className="relative flex w-full items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--on-surface-subtle)]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter"
            className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-input)] py-1.5 pr-7 pl-8 text-[12px] text-[var(--on-surface)] placeholder:text-[var(--on-surface-subtle)] focus:border-[var(--accent-blue)] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 cursor-pointer text-[var(--on-surface-subtle)] hover:text-[var(--on-surface)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between">
          <PopoverSelect
            value={sortOrder}
            options={SORT_OPTIONS}
            triggerIcon={
              <ArrowUpDown className="h-3 w-3 text-[var(--on-surface-subtle)]" />
            }
            onChange={onChangeSort}
          />
          <span className="pr-1 text-[11px] tabular-nums text-[var(--on-surface-subtle)]">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
          </span>
        </div>
      </div>

      {/* Flush Full-Bleed Note Rows with Hairline Dividers */}
      <div className="flex-1 divide-y divide-[var(--border-hairline)] overflow-y-auto">
        {notes.map((note) => {
          const isSelected = note.id === selectedNoteId
          const progress = getChecklistProgress(note.body)

          return (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              onContextMenu={(e) => {
                e.preventDefault()
                void onNoteContextMenu(note)
              }}
              className={cn(
                'relative flex w-full cursor-pointer flex-col gap-1.5 rounded-none px-3.5 py-2.5 text-left transition-colors',
                isSelected
                  ? 'bg-[var(--surface-active)]'
                  : 'hover:bg-[var(--surface-elevated)]'
              )}
            >
              {isSelected && (
                <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-blue)]" />
              )}

              <div className="flex items-start gap-1.5">
                {note.isPinned ? (
                  <Bookmark className="mt-[2px] h-3.5 w-3.5 shrink-0 fill-[var(--accent-blue)] text-[var(--accent-blue)]" />
                ) : note.status !== 'none' ? (
                  <StatusIcon
                    status={note.status}
                    className="mt-[2px] h-3.5 w-3.5 shrink-0"
                  />
                ) : null}
                <span className="line-clamp-2 flex-1 text-[13px] leading-snug font-semibold tracking-tight text-[var(--on-surface)]">
                  {note.title || 'Untitled Note'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-0.5 text-[11px] font-medium text-[var(--accent-blue)]">
                  {formatRelativeTime(note.updatedAt)}
                </span>

                {progress && (
                  <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] tabular-nums text-[var(--on-surface-muted)]">
                    <ClipboardCheck className="h-3 w-3 shrink-0" />
                    <span className="h-[5px] w-7 overflow-hidden rounded-full border border-[var(--border-pill)] bg-[var(--surface-input)]">
                      <span
                        style={{
                          width: `${Math.round((progress.completed / progress.total) * 100)}%`
                        }}
                        className="block h-full rounded-full bg-[var(--on-surface-muted)]"
                      />
                    </span>
                    <span>
                      {progress.completed} of {progress.total}
                    </span>
                  </span>
                )}

                {note.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className={cn(
                      'inline-flex items-center justify-center rounded-full border px-2 pt-[3.5px] pb-[2.5px] text-[10px] leading-none font-medium',
                      getTagColor(tag.name).pill
                    )}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>

              <span className="truncate text-[12px] leading-[17px] text-[var(--on-surface-muted)]">
                {extractExcerpt(note.body, 88)}
              </span>
            </button>
          )
        })}

        {notes.length === 0 && (
          <div className="px-4 py-14 text-center">
            <p className="text-xs text-[var(--on-surface-subtle)]">
              {searchInput.trim() ? 'No matching notes' : 'No notes yet'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
