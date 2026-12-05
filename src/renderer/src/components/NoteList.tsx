import { PanelLeft, Search, SquarePen, X } from 'lucide-react'
import type { Note } from '../../../shared/types'
import { cn } from '../lib/utils'
import { extractExcerpt, formatRelativeTime } from '../utils/format'
import { StatusIcon } from './EditorPane'

export type NoteSortOrder = 'updated' | 'created' | 'title'

const SORT_LABELS: Record<NoteSortOrder, string> = {
  updated: 'Date Updated ↓',
  created: 'Date Created ↓',
  title: 'Title A–Z'
}

interface NoteListProps {
  notes: Note[]
  selectedNoteId: string | null
  sectionTitle: string
  searchInput: string
  sortOrder: NoteSortOrder
  sidebarOpen: boolean
  onToggleSidebar: () => void
  onSearchChange: (value: string) => void
  onCycleSort: () => void
  onSelectNote: (id: string) => void
  onCreateNote: () => void
}

export function NoteList({
  notes,
  selectedNoteId,
  sectionTitle,
  searchInput,
  sortOrder,
  sidebarOpen,
  onToggleSidebar,
  onSearchChange,
  onCycleSort,
  onSelectNote,
  onCreateNote
}: NoteListProps) {
  return (
    <section className="flex h-full w-[320px] shrink-0 flex-col border-r border-[#242428] bg-[#0f0f11]">
      {/* Column Header: Sidebar Toggle | Centered Title | New Note */}
      <div className="flex h-10 shrink-0 items-center justify-between px-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          className="cursor-pointer rounded p-1 text-[#9599a4] transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <h2 className="truncate px-2 text-[14px] font-medium text-[#e6e8ee]">
          {sectionTitle}
        </h2>

        <button
          type="button"
          onClick={onCreateNote}
          title="New Note"
          className="cursor-pointer rounded p-1 text-[#9599a4] transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <SquarePen className="h-4 w-4" />
        </button>
      </div>

      {/* Search Box + Sort Pill */}
      <div className="border-b border-[#222429] px-3 pt-1 pb-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#646873]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            className="h-8 w-full rounded-md border border-[#282a30] bg-[#16171a] pr-7 pl-8 text-[13px] text-[#e4e6eb] placeholder:text-[#646873] focus:border-[#4b6082] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[#6d7078] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-2">
          <button
            type="button"
            onClick={onCycleSort}
            title="Change sort order"
            className="inline-flex h-6 cursor-pointer items-center rounded border border-[#2a2c33] bg-[#16171a] px-2 text-[11px] font-medium text-[#9ea3ae] transition-colors hover:border-[#3c3f4a] hover:text-white"
          >
            {SORT_LABELS[sortOrder]}
          </button>
        </div>
      </div>

      {/* Full-Bleed Hairline-Separated Note Rows */}
      <div className="flex-1 overflow-y-auto">
        {notes.map((note) => {
          const isSelected = note.id === selectedNoteId
          return (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              className={cn(
                'block w-full cursor-pointer border-b border-[#222429] px-3.5 py-3 text-left transition-colors',
                isSelected
                  ? 'bg-[#384a66]'
                  : 'bg-transparent hover:bg-white/[0.03]'
              )}
            >
              <div className="flex items-start gap-1.5">
                {note.status !== 'none' && (
                  <StatusIcon
                    status={note.status}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                )}
                <h3 className="line-clamp-2 flex-1 text-[13.5px] leading-snug font-semibold text-[#f1f3f7]">
                  {note.title || 'Untitled Note'}
                </h3>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    'text-[11.5px]',
                    isSelected ? 'text-[#8ec0ff]' : 'text-[#5b93e6]'
                  )}
                >
                  {formatRelativeTime(note.updatedAt)}
                </span>

                {note.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag.id}
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10.5px] leading-none font-medium',
                      isSelected
                        ? 'bg-white/[0.15] text-[#dce5f5]'
                        : 'bg-[#26282e] text-[#a5aab5]'
                    )}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>

              <p
                className={cn(
                  'mt-1 truncate text-[12.5px]',
                  isSelected ? 'text-[#cdd7e6]' : 'text-[#8c919c]'
                )}
              >
                {extractExcerpt(note.body, 90)}
              </p>
            </button>
          )
        })}

        {notes.length === 0 && (
          <div className="px-4 py-14 text-center">
            <p className="text-xs text-[#6d7078]">
              {searchInput.trim() ? 'No matching notes' : 'No notes here'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
