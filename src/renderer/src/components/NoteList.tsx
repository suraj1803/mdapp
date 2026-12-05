import { FileText, Pin, Plus } from 'lucide-react'
import type { Note } from '../../../shared/types'
import { extractExcerpt, formatRelativeTime } from '../utils/format'

interface NoteListProps {
  notes: Note[]
  selectedNoteId: string | null
  sectionTitle: string
  searchQuery: string
  onSelectNote: (id: string) => void
  onCreateNote: () => void
}

export function NoteList({
  notes,
  selectedNoteId,
  sectionTitle,
  searchQuery,
  onSelectNote,
  onCreateNote
}: NoteListProps) {
  return (
    <section className="flex h-full w-72 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-0)]">
      {/* Section Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2.5">
        <div className="min-w-0">
          <h2 className="truncate text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {sectionTitle}
          </h2>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'}
            {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNote}
          title="New Note"
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-2)] p-1.5 text-[var(--text-secondary)] transition hover:border-amber-500/50 hover:text-amber-300"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Scrollable Note Cards */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
        {notes.map((note) => {
          const isSelected = note.id === selectedNoteId
          return (
            <button
              key={note.id}
              type="button"
              onClick={() => onSelectNote(note.id)}
              className={`group relative w-full rounded-lg border p-3 text-left transition ${
                isSelected
                  ? 'border-amber-500/40 bg-[var(--surface-2)] shadow-sm'
                  : 'border-transparent bg-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--surface-1)]'
              }`}
            >
              {/* Active left accent bar */}
              {isSelected && (
                <span className="absolute top-2.5 bottom-2.5 left-0 w-0.5 rounded-r bg-amber-400" />
              )}

              <div className="flex items-start justify-between gap-2">
                <h3
                  className={`truncate text-sm font-medium ${
                    isSelected ? 'text-white' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {note.title || 'Untitled Note'}
                </h3>
                {note.isPinned && (
                  <Pin className="mt-0.5 h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                )}
              </div>

              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                {extractExcerpt(note.body)}
              </p>

              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-muted)]">
                  {formatRelativeTime(note.updatedAt)}
                </span>
                {note.tags.length > 0 && (
                  <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                    {note.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag.id}
                        className="truncate rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-300"
                      >
                        #{tag.name}
                      </span>
                    ))}
                    {note.tags.length > 2 && (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        +{note.tags.length - 2}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </button>
          )
        })}

        {notes.length === 0 && (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <FileText className="h-8 w-8 text-[var(--text-muted)] opacity-50" />
            <p className="mt-2.5 text-sm font-medium text-[var(--text-secondary)]">
              No notes here
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {searchQuery.trim()
                ? 'Try a different search term.'
                : 'Create your first note to get started.'}
            </p>
            {!searchQuery.trim() && (
              <button
                type="button"
                onClick={onCreateNote}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400"
              >
                <Plus className="h-3.5 w-3.5" />
                New Note
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
