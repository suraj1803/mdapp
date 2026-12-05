import { Filter, PanelLeft, Pin, SquarePen, X } from 'lucide-react'
import type { Note } from '../../../shared/types'
import { extractExcerpt, formatRelativeTime } from '../utils/format'
import { getTagColor } from '../utils/colors'
import { StatusIcon } from './EditorPane'

interface NoteListProps {
  notes: Note[]
  selectedNoteId: string | null
  sectionTitle: string
  searchInput: string
  sidebarOpen: boolean
  onToggleSidebar: () => void
  onSearchChange: (value: string) => void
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
    <section className="flex h-full w-[300px] shrink-0 flex-col border-r border-white/[0.06] bg-[#131418]">
      {/* Column Header: Sidebar Toggle | Centered Title | New Note */}
      <div className="flex h-11 shrink-0 items-center justify-between px-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          className="rounded p-1.5 text-[#8b92a3] transition hover:bg-white/[0.06] hover:text-white"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <h2 className="truncate px-2 text-[14px] font-medium text-[#e2e5ec]">
          {sectionTitle}
        </h2>

        <button
          type="button"
          onClick={onCreateNote}
          title="New Note"
          className="rounded p-1.5 text-[#8b92a3] transition hover:bg-white/[0.06] hover:text-white"
        >
          <SquarePen className="h-4 w-4" />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="border-b border-white/[0.06] px-3 pb-2.5">
        <div className="relative">
          <Filter className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#5c6374]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter"
            className="w-full rounded-md bg-[#1e212a] py-1.5 pr-7 pl-8 text-[13px] text-[#e2e5ec] placeholder:text-[#5c6374] focus:ring-1 focus:ring-[#4f74a8] focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 text-[#6f7687] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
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
              className={`block w-full border-b border-white/[0.06] px-3.5 py-3 text-left transition ${
                isSelected
                  ? 'bg-[#3b4b64]'
                  : 'bg-transparent hover:bg-white/[0.03]'
              }`}
            >
              {/* Title Line */}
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
                {note.isPinned && (
                  <Pin className="mt-0.5 h-3 w-3 shrink-0 text-[#9ec2f5]" />
                )}
              </div>

              {/* Metadata Row: Blue timestamp + colored tag pills */}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-[11.5px] ${
                    isSelected ? 'text-[#9ec2f5]' : 'text-[#5b8fd9]'
                  }`}
                >
                  {formatRelativeTime(note.updatedAt)}
                </span>

                {note.tags.slice(0, 3).map((tag) => {
                  const color = getTagColor(tag.name)
                  return (
                    <span
                      key={tag.id}
                      className={`rounded-full px-1.5 py-0.5 text-[10.5px] leading-none font-medium ${color.pill}`}
                    >
                      {tag.name}
                    </span>
                  )
                })}
              </div>

              {/* 1-Line Excerpt */}
              <p
                className={`mt-1 truncate text-[12.5px] ${
                  isSelected ? 'text-[#cbd5e4]' : 'text-[#7e8596]'
                }`}
              >
                {extractExcerpt(note.body, 90)}
              </p>
            </button>
          )
        })}

        {notes.length === 0 && (
          <div className="px-4 py-12 text-center">
            <p className="text-xs text-[#6f7687]">
              {searchInput.trim() ? 'No matching notes' : 'No notes in this view'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
