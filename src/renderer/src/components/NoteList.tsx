import { PanelLeft, Pin, Search, SquarePen, X } from 'lucide-react'
import type { Note } from '../../../shared/types'
import { cn } from '../lib/utils'
import { extractExcerpt, formatRelativeTime } from '../utils/format'
import { getTagColor } from '../utils/colors'
import { StatusIcon } from './EditorPane'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Input } from './ui/input'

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
    <section className="flex h-full w-[308px] shrink-0 flex-col border-r border-white/[0.085] bg-[#09090b]">
      {/* Column Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.085] px-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
          <h2 className="truncate text-[13.5px] font-semibold tracking-tight text-zinc-100">
            {sectionTitle}
          </h2>
          <span className="rounded border border-white/[0.085] bg-[#111114] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-zinc-500">
            {notes.length}
          </span>
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={onCreateNote}
          title="New Note"
          className="h-7 w-7 border-white/[0.1] bg-[#111114] text-zinc-300 hover:border-white/[0.2] hover:bg-zinc-900 hover:text-zinc-50"
        >
          <SquarePen className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Signature diagonal-hatched architectural band aligned with Sidebar */}
      <div className="hatched-strip h-2.5 shrink-0 border-b border-white/[0.085]" />

      {/* Filter Input */}
      <div className="border-b border-white/[0.085] px-3 py-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <Input
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter notes..."
            className="border-white/[0.09] bg-[#0e0e11] pr-7 pl-8 focus-visible:border-white/[0.22]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-zinc-500 hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Hairline-Separated Architectural Note Rows */}
      <div className="flex-1 overflow-y-auto">
        {notes.map((note) => {
          const isSelected = note.id === selectedNoteId
          return (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              className={cn(
                'relative block w-full cursor-pointer border-b border-white/[0.07] px-3.5 py-3 text-left transition-colors',
                isSelected
                  ? 'bg-[#121216]'
                  : 'bg-transparent hover:bg-white/[0.025]'
              )}
            >
              {isSelected && (
                <span className="absolute top-0 bottom-0 left-0 w-[2px] bg-zinc-100" />
              )}

              <div className="flex items-start gap-2">
                {note.status !== 'none' && (
                  <StatusIcon
                    status={note.status}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                )}
                <h3
                  className={cn(
                    'line-clamp-2 flex-1 text-[13px] leading-snug font-medium tracking-tight',
                    isSelected ? 'text-zinc-50' : 'text-zinc-200'
                  )}
                >
                  {note.title || 'Untitled Note'}
                </h3>
                {note.isPinned && (
                  <Pin className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                )}
              </div>

              <p className="mt-1 line-clamp-1 text-xs text-zinc-500">
                {extractExcerpt(note.body, 88)}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10.5px] text-zinc-500">
                  {formatRelativeTime(note.updatedAt)}
                </span>

                {note.tags.slice(0, 3).map((tag) => {
                  const color = getTagColor(tag.name)
                  return (
                    <Badge key={tag.id} className={cn('px-1.5 py-0.5 text-[10px]', color.pill)}>
                      {tag.name}
                    </Badge>
                  )
                })}
              </div>
            </button>
          )
        })}

        {notes.length === 0 && (
          <div className="dot-pattern flex h-full flex-col items-center justify-center px-4 py-14 text-center">
            <p className="text-xs font-medium text-zinc-400">
              {searchInput.trim() ? 'No matching notes' : 'No notes yet'}
            </p>
            <p className="mt-1 text-[11px] text-zinc-600">
              {searchInput.trim()
                ? 'Try clearing or changing your filter.'
                : 'Click the compose icon above to start writing.'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
