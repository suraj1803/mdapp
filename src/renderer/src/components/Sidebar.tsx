import { useState, type FormEvent } from 'react'
import {
  BookOpen,
  Check,
  FolderPlus,
  Hash,
  Layers,
  Pencil,
  Pin,
  Trash2,
  X
} from 'lucide-react'
import type { Notebook, Tag } from '../../../shared/types'

export type ActiveNav =
  | { type: 'all' }
  | { type: 'pinned' }
  | { type: 'notebook'; id: string }
  | { type: 'tag'; id: string }

interface SidebarProps {
  notebooks: Notebook[]
  tags: Tag[]
  totalNotesCount: number
  pinnedNotesCount: number
  activeNav: ActiveNav
  onSelectNav: (nav: ActiveNav) => void
  onCreateNotebook: (name: string) => Promise<void>
  onRenameNotebook: (id: string, name: string) => Promise<void>
  onDeleteNotebook: (id: string) => Promise<void>
}

export function Sidebar({
  notebooks,
  tags,
  totalNotesCount,
  pinnedNotesCount,
  activeNav,
  onSelectNav,
  onCreateNotebook,
  onRenameNotebook,
  onDeleteNotebook
}: SidebarProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed) return
    await onCreateNotebook(trimmed)
    setNewName('')
    setIsCreating(false)
  }

  async function handleRenameSubmit(e: FormEvent, id: string) {
    e.preventDefault()
    const trimmed = editingName.trim()
    if (!trimmed) return
    await onRenameNotebook(id, trimmed)
    setEditingId(null)
    setEditingName('')
  }

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-1)] select-none">
      <div className="flex-1 overflow-y-auto px-2.5 py-3">
        {/* Library Section */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => onSelectNav({ type: 'all' })}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition ${
              activeNav.type === 'all'
                ? 'bg-[var(--surface-3)] font-medium text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-400" />
              All Notes
            </span>
            <span className="rounded-full bg-[var(--surface-0)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
              {totalNotesCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectNav({ type: 'pinned' })}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition ${
              activeNav.type === 'pinned'
                ? 'bg-[var(--surface-3)] font-medium text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <Pin className="h-4 w-4 text-amber-400" />
              Pinned
            </span>
            <span className="rounded-full bg-[var(--surface-0)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
              {pinnedNotesCount}
            </span>
          </button>
        </div>

        {/* Notebooks Section */}
        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Notebooks
            </span>
            <button
              type="button"
              onClick={() => {
                setIsCreating((prev) => !prev)
                setNewName('')
              }}
              title="New Notebook"
              className="rounded p-1 text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-white"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          {isCreating && (
            <form onSubmit={handleCreateSubmit} className="mb-2 flex items-center gap-1 px-1">
              <input
                type="text"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsCreating(false)
                }}
                placeholder="Notebook name..."
                className="w-full rounded-md border border-amber-500/50 bg-[var(--surface-0)] px-2 py-1 text-xs text-white placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded p-1 text-emerald-400 hover:bg-[var(--surface-2)]"
                title="Create"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
                title="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          <div className="space-y-0.5">
            {notebooks.map((nb) => {
              const isSelected = activeNav.type === 'notebook' && activeNav.id === nb.id
              const isEditing = editingId === nb.id

              if (isEditing) {
                return (
                  <form
                    key={nb.id}
                    onSubmit={(e) => handleRenameSubmit(e, nb.id)}
                    className="flex items-center gap-1 px-1 py-0.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      className="w-full rounded-md border border-amber-500/50 bg-[var(--surface-0)] px-2 py-1 text-xs text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded p-1 text-emerald-400 hover:bg-[var(--surface-2)]"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )
              }

              return (
                <div
                  key={nb.id}
                  className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition ${
                    isSelected
                      ? 'bg-[var(--surface-3)] font-medium text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectNav({ type: 'notebook', id: nb.id })}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <BookOpen
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-amber-400' : 'text-[var(--text-muted)]'
                      }`}
                    />
                    <span className="truncate">{nb.name}</span>
                  </button>

                  <div className="ml-1 flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(nb.id)
                        setEditingName(nb.name)
                      }}
                      title="Rename notebook"
                      className="hidden rounded p-0.5 text-[var(--text-muted)] hover:text-white group-hover:inline-flex"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNotebook(nb.id)}
                      title="Delete notebook"
                      className="hidden rounded p-0.5 text-[var(--text-muted)] hover:text-red-400 group-hover:inline-flex"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <span className="px-1 text-[11px] text-[var(--text-muted)] group-hover:hidden">
                      {nb.noteCount}
                    </span>
                  </div>
                </div>
              )
            })}

            {notebooks.length === 0 && !isCreating && (
              <p className="px-2.5 py-1 text-xs text-[var(--text-muted)]">
                No notebooks yet
              </p>
            )}
          </div>
        </div>

        {/* Tags Cloud Section */}
        <div className="mt-6">
          <div className="mb-2 flex items-center gap-1.5 px-2">
            <Hash className="h-3 w-3 text-indigo-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Tags
            </span>
          </div>

          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 px-1.5">
              {tags.map((tag) => {
                const isSelected = activeNav.type === 'tag' && activeNav.id === tag.id
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectNav({ type: 'tag', id: tag.id })}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition ${
                      isSelected
                        ? 'border-indigo-400/60 bg-indigo-500/20 font-medium text-indigo-200'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-secondary)] hover:border-indigo-400/40 hover:text-white'
                    }`}
                  >
                    <span>#{tag.name}</span>
                    <span className="text-[10px] opacity-65">{tag.noteCount}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="px-2.5 text-xs text-[var(--text-muted)]">No tags yet</p>
          )}
        </div>
      </div>

      {/* Subtle footer */}
      <div className="border-t border-[var(--border-subtle)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
        Local SQLite · WAL
      </div>
    </aside>
  )
}
