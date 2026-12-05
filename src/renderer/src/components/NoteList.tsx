import {
  Bookmark,
  Filter,
  ListChecks,
  PanelLeft,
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

export type NoteSortOrder = 'updated' | 'created' | 'title'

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
  sidebarOpen,
  onToggleSidebar,
  onSearchChange,
  onSelectNote,
  onCreateNote
}: NoteListProps) {
  return (
    <section
      aria-label="Note list"
      className="flex h-full w-72 shrink-0 flex-col border-r border-[#232329] bg-[#141418]"
    >
      {/* Top Header */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#232329] px-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[#9A9AA4] transition-colors hover:bg-[#1C1C22] hover:text-[#ECECEF]"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <span className="truncate px-2 text-[13px] font-semibold text-[#ECECEF]">
          {sectionTitle}
        </span>

        <button
          type="button"
          onClick={onCreateNote}
          aria-label="New note"
          title="New Note"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[#9A9AA4] transition-colors hover:bg-[#1C1C22] hover:text-[#ECECEF]"
        >
          <SquarePen className="h-4 w-4" />
        </button>
      </div>

      {/* Filter Input */}
      <div className="border-b border-[#232329] p-2.5">
        <div className="relative flex w-full items-center">
          <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#7C7C86]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter"
            className="w-full rounded-md border border-[#232329] bg-[#19191E] py-1.5 pr-7 pl-8 text-[12.5px] text-[#ECECEF] placeholder:text-[#7C7C86] focus:border-[#60A5FA]/60 focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 cursor-pointer text-[#7C7C86] hover:text-[#ECECEF]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Rounded Note Cards (QuillMark style) */}
      <div className="flex flex-1 flex-col gap-1 overflow-y-auto p-1.5">
        {notes.map((note) => {
          const isSelected = note.id === selectedNoteId
          const progress = getChecklistProgress(note.body)

          return (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              className={cn(
                'flex w-full cursor-pointer flex-col gap-1 rounded-md border px-3 py-2.5 text-left transition-colors',
                isSelected
                  ? 'border-[#232329] bg-[#23232B]'
                  : 'border-transparent hover:bg-[#1C1C22]'
              )}
            >
              <div className="flex items-start gap-1.5">
                {note.isPinned && (
                  <Bookmark className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-[#60A5FA] text-[#60A5FA]" />
                )}
                {note.status !== 'none' && (
                  <StatusIcon
                    status={note.status}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                )}
                <span className="line-clamp-2 flex-1 text-[13px] leading-snug font-semibold text-[#ECECEF]">
                  {note.title || 'Untitled Note'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11.5px] text-[#60A5FA]">
                  {formatRelativeTime(note.updatedAt)}
                </span>

                {progress && (
                  <span className="inline-flex items-center gap-1 text-[11.5px] tabular-nums text-[#9A9AA4]">
                    <ListChecks className="h-3 w-3" />
                    {progress.completed} of {progress.total}
                  </span>
                )}

                {note.tags.slice(0, 3).map((tag) => {
                  const color = getTagColor(tag.name)
                  return (
                    <span
                      key={tag.id}
                      className={cn(
                        'rounded border px-1.5 py-0.5 text-[11px] leading-none font-medium',
                        color.pill
                      )}
                    >
                      {tag.name}
                    </span>
                  )
                })}
              </div>

              <span className="truncate text-[12.5px] text-[#9A9AA4]">
                {extractExcerpt(note.body, 88)}
              </span>
            </button>
          )
        })}

        {notes.length === 0 && (
          <div className="px-4 py-14 text-center">
            <p className="text-xs text-[#7C7C86]">
              {searchInput.trim() ? 'No matching notes' : 'No notes yet'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
