import {
  Bookmark,
  ClipboardCheck,
  PanelLeft,
  Search,
  SquarePen,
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
import { Tooltip } from './ui/tooltip'

export type NoteSortOrder = 'updated' | 'created' | 'title'

interface NoteListProps {
  width: number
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
  width,
  notes,
  selectedNoteId,
  sectionTitle,
  searchInput,
  sidebarOpen,
  onToggleSidebar,
  onSearchChange,
  onSelectNote,
  onCreateNote
}: NoteListProps) {
  return (
    <section
      aria-label="Note list"
      style={{ width }}
      className="flex h-full shrink-0 flex-col bg-[#131317]"
    >
      {/* Top Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#212128] px-2.5">
        <Tooltip label={sidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}>
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#94949E] transition-colors hover:bg-[#24242E] hover:text-white active:bg-[#2E2E3A]"
          >
            <PanelLeft className="h-[18px] w-[18px]" />
          </button>
        </Tooltip>

        <span className="truncate px-2 text-[13px] font-semibold tracking-tight text-[#ECECEF]">
          {sectionTitle}
        </span>

        <Tooltip label="New Note">
          <button
            type="button"
            onClick={onCreateNote}
            aria-label="New note"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#94949E] transition-colors hover:bg-[#24242E] hover:text-white active:bg-[#2E2E3A]"
          >
            <SquarePen className="h-[18px] w-[18px]" />
          </button>
        </Tooltip>
      </div>

      {/* Filter Input */}
      <div className="border-b border-[#212128] p-2.5">
        <div className="relative flex w-full items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#6E6E78]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter"
            className="w-full rounded-md border border-[#212128] bg-[#17171C] py-1.5 pr-7 pl-8 text-[12px] text-[#ECECEF] placeholder:text-[#6E6E78] focus:border-[#60A5FA]/60 focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 cursor-pointer text-[#6E6E78] hover:text-[#ECECEF]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Flush Full-Bleed Note Rows with Hairline Dividers */}
      <div className="flex-1 divide-y divide-[#212128] overflow-y-auto">
        {notes.map((note) => {
          const isSelected = note.id === selectedNoteId
          const progress = getChecklistProgress(note.body)

          return (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              className={cn(
                'relative flex w-full cursor-pointer flex-col gap-1.5 rounded-none px-3.5 py-2.5 text-left transition-colors',
                isSelected ? 'bg-[#262936]' : 'hover:bg-[#1C1D25]'
              )}
            >
              {isSelected && (
                <span className="absolute inset-y-0 left-0 w-[2px] bg-[#60A5FA]" />
              )}
              <div className="flex items-start gap-1.5">
                {note.isPinned ? (
                  <Bookmark className="mt-[2px] h-3.5 w-3.5 shrink-0 fill-[#60A5FA] text-[#60A5FA]" />
                ) : note.status !== 'none' ? (
                  <StatusIcon
                    status={note.status}
                    className="mt-[2px] h-3.5 w-3.5 shrink-0"
                  />
                ) : null}
                <span className="line-clamp-2 flex-1 text-[13px] leading-snug font-semibold tracking-tight text-[#ECECEF]">
                  {note.title || 'Untitled Note'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-0.5 text-[11px] font-medium text-[#60A5FA]/95">
                  {formatRelativeTime(note.updatedAt)}
                </span>

                {progress && (
                  <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] tabular-nums text-[#C4C9D6]">
                    <ClipboardCheck className="h-3 w-3 shrink-0 text-[#9CA3B5]" />
                    <span className="h-[5px] w-7 overflow-hidden rounded-full border border-white/20 bg-white/[0.06]">
                      <span
                        style={{
                          width: `${Math.round((progress.completed / progress.total) * 100)}%`
                        }}
                        className="block h-full rounded-full bg-[#C4C9D6]"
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
                      'rounded-full border px-1.5 py-[1px] text-[10px] leading-[14px] font-medium',
                      isSelected
                        ? 'border-white/[0.18] bg-white/[0.06] text-[#C4C9D6]'
                        : getTagColor(tag.name).pill
                    )}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>

              <span className="truncate text-[12px] leading-[17px] text-[#94949E]">
                {extractExcerpt(note.body, 88)}
              </span>
            </button>
          )
        })}

        {notes.length === 0 && (
          <div className="px-4 py-14 text-center">
            <p className="text-xs text-[#6E6E78]">
              {searchInput.trim() ? 'No matching notes' : 'No notes yet'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
