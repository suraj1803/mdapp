import { useState, type FormEvent } from 'react'
import {
  Check,
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  Monitor,
  Moon,
  Pencil,
  Pin,
  Plus,
  Search,
  Sun,
  Trash2,
  Upload,
  X
} from 'lucide-react'
import type { Notebook, NoteStatus, Tag, ThemeMode } from '../../../shared/types'
import { cn } from '../lib/utils'
import { getTagColor, STATUS_ITEMS } from '../utils/colors'
import { StatusIcon } from './EditorPane'
import { Tooltip } from './ui/tooltip'

export type ActiveNav =
  | { type: 'all' }
  | { type: 'pinned' }
  | { type: 'trash' }
  | { type: 'notebook'; id: string }
  | { type: 'status'; status: NoteStatus }
  | { type: 'tag'; id: string }

interface SidebarProps {
  width: number
  notebooks: Notebook[]
  tags: Tag[]
  totalNotesCount: number
  pinnedNotesCount: number
  trashedNotesCount: number
  statusCounts: Record<NoteStatus, number>
  activeNav: ActiveNav
  themeMode: ThemeMode
  onSelectNav: (nav: ActiveNav) => void
  onOpenCommandPalette: () => void
  onImportMarkdown: () => Promise<void>
  onCycleTheme: () => Promise<void>
  onCreateNotebook: (name: string) => Promise<void>
  onRenameNotebook: (id: string, name: string) => Promise<void>
  onDeleteNotebook: (id: string) => Promise<void>
}

export function Sidebar({
  width,
  notebooks,
  tags,
  totalNotesCount,
  pinnedNotesCount,
  trashedNotesCount,
  statusCounts,
  activeNav,
  themeMode,
  onSelectNav,
  onOpenCommandPalette,
  onImportMarkdown,
  onCycleTheme,
  onCreateNotebook,
  onRenameNotebook,
  onDeleteNotebook
}: SidebarProps) {
  const [isCreating, setIsCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [statusOpen, setStatusOpen] = useState(true)
  const [tagsOpen, setTagsOpen] = useState(true)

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
    <aside
      style={{ width }}
      className="flex h-full shrink-0 flex-col bg-[var(--surface-sidebar)] select-none"
    >
      {/* Brand + Quick Search (aligned h-11 header across all 3 columns) */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-3.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-[var(--border-pill)] bg-[var(--surface-elevated)] text-[var(--accent-blue)]">
            <FileCode2 className="h-3.5 w-3.5" />
          </span>
          <span className="text-[12.5px] font-semibold tracking-[-0.015em] text-[var(--on-surface)]">
            QuillMark
          </span>
        </div>

        <Tooltip label="Quick Search" shortcut="Ctrl+K">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Quick Search"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
          >
            <Search className="h-[15px] w-[15px]" />
          </button>
        </Tooltip>
      </div>

      {/* Scrollable Flush Full-Bleed Sections */}
      <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto pt-2 pb-4">
        {/* Primary */}
        <nav aria-label="Primary collections" className="flex flex-col">
          <button
            type="button"
            onClick={() => onSelectNav({ type: 'all' })}
            className={cn(
              'relative flex h-7 cursor-pointer items-center justify-between rounded-none px-3.5 text-[12px] font-medium tracking-[-0.008em] transition-colors',
              activeNav.type === 'all'
                ? 'bg-[var(--surface-active)] text-[var(--on-surface)]'
                : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]'
            )}
          >
            {activeNav.type === 'all' && (
              <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-blue)]" />
            )}
            <span className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
              <span>All Notes</span>
            </span>
            <span
              className={cn(
                'text-[10.5px] tabular-nums text-[var(--on-surface-subtle)]',
                totalNotesCount === 0 && 'opacity-45'
              )}
            >
              {totalNotesCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectNav({ type: 'pinned' })}
            className={cn(
              'relative flex h-7 cursor-pointer items-center justify-between rounded-none px-3.5 text-[12px] font-medium tracking-[-0.008em] transition-colors',
              activeNav.type === 'pinned'
                ? 'bg-[var(--surface-active)] text-[var(--on-surface)]'
                : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]'
            )}
          >
            {activeNav.type === 'pinned' && (
              <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-blue)]" />
            )}
            <span className="flex items-center gap-2">
              <Pin className="h-3.5 w-3.5" />
              <span>Pinned</span>
            </span>
            <span
              className={cn(
                'text-[10.5px] tabular-nums text-[var(--on-surface-subtle)]',
                pinnedNotesCount === 0 && 'opacity-45'
              )}
            >
              {pinnedNotesCount}
            </span>
          </button>
        </nav>

        {/* Notebooks */}
        <div className="flex flex-col">
          <div className="flex h-6 items-center justify-between px-3.5">
            <span className="text-[10px] font-semibold tracking-[0.06em] text-[var(--on-surface-subtle)] uppercase">
              Notebooks
            </span>
            <div className="flex items-center gap-1 text-[var(--on-surface-subtle)]">
              <Tooltip label="Search" shortcut="Ctrl+K">
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
                >
                  <Search className="h-3 w-3" />
                </button>
              </Tooltip>
              <Tooltip label="New Notebook">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating((prev) => !prev)
                    setNewName('')
                  }}
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </Tooltip>
            </div>
          </div>

          {isCreating && (
            <form
              onSubmit={handleCreateSubmit}
              className="my-1 flex items-center gap-1 px-3"
            >
              <input
                type="text"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsCreating(false)
                }}
                placeholder="Notebook name…"
                className="h-7 w-full rounded-md border border-[var(--border-pill)] bg-[var(--surface-input)] px-2 text-xs text-[var(--on-surface)] placeholder:text-[var(--on-surface-subtle)] focus:border-[var(--accent-blue)] focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded p-1 text-[var(--accent-blue)] hover:bg-[var(--surface-hover)]"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="cursor-pointer rounded p-1 text-[var(--on-surface-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {notebooks.map((nb) => {
            const isSelected =
              activeNav.type === 'notebook' && activeNav.id === nb.id
            const isEditing = editingId === nb.id

            if (isEditing) {
              return (
                <form
                  key={nb.id}
                  onSubmit={(e) => handleRenameSubmit(e, nb.id)}
                  className="flex items-center gap-1 px-3 py-0.5"
                >
                  <input
                    type="text"
                    autoFocus
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                    className="h-7 w-full rounded-md border border-[var(--border-pill)] bg-[var(--surface-input)] px-2 text-xs text-[var(--on-surface)] focus:border-[var(--accent-blue)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded p-1 text-[var(--accent-blue)] hover:bg-[var(--surface-hover)]"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              )
            }

            return (
              <div
                key={nb.id}
                onContextMenu={(e) => {
                  e.preventDefault()
                  void window.api.showNotebookContextMenu(nb.id).then((action) => {
                    if (action === 'rename') {
                      setEditingId(nb.id)
                      setEditingName(nb.name)
                    } else if (action === 'delete') {
                      void onDeleteNotebook(nb.id)
                    }
                  })
                }}
                className={cn(
                  'group relative flex h-7 items-center justify-between rounded-none px-3.5 text-[12px] font-medium tracking-[-0.008em] transition-colors',
                  isSelected
                    ? 'bg-[var(--surface-active)] text-[var(--on-surface)]'
                    : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]'
                )}
              >
                {isSelected && (
                  <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-blue)]" />
                )}
                <button
                  type="button"
                  onClick={() => onSelectNav({ type: 'notebook', id: nb.id })}
                  className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <Folder className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{nb.name}</span>
                </button>

                <div className="ml-1 flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(nb.id)
                      setEditingName(nb.name)
                    }}
                    aria-label={`Rename ${nb.name}`}
                    className="hidden h-5 w-5 cursor-pointer items-center justify-center rounded text-[var(--on-surface-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] group-hover:inline-flex"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNotebook(nb.id)}
                    aria-label={`Delete ${nb.name}`}
                    className="hidden h-5 w-5 cursor-pointer items-center justify-center rounded text-[var(--on-surface-muted)] hover:bg-[var(--accent-red)]/15 hover:text-[var(--accent-red)] group-hover:inline-flex"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                  <span
                    className={cn(
                      'text-[10.5px] tabular-nums text-[var(--on-surface-subtle)] group-hover:hidden',
                      nb.noteCount === 0 && 'opacity-45'
                    )}
                  >
                    {nb.noteCount}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Status */}
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => setStatusOpen((o) => !o)}
            className="flex h-6 w-full cursor-pointer items-center justify-between px-3.5 text-[10px] font-semibold tracking-[0.06em] text-[var(--on-surface-subtle)] uppercase transition-colors hover:text-[var(--on-surface-muted)]"
          >
            <span>Status</span>
            <ChevronRight
              className={cn(
                'h-3 w-3 transition-transform duration-150',
                statusOpen && 'rotate-90'
              )}
            />
          </button>

          <div
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-[280ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
              statusOpen
                ? 'grid-rows-[1fr] opacity-100'
                : 'pointer-events-none grid-rows-[0fr] opacity-0'
            )}
          >
            <div className="flex flex-col overflow-hidden">
              {STATUS_ITEMS.map((item) => {
                const isSelected =
                  activeNav.type === 'status' && activeNav.status === item.value
                const count = statusCounts[item.value] ?? 0
                return (
                  <button
                    key={item.value}
                    type="button"
                    tabIndex={statusOpen ? 0 : -1}
                    onClick={() =>
                      onSelectNav({ type: 'status', status: item.value })
                    }
                    className={cn(
                      'relative flex h-7 cursor-pointer items-center justify-between rounded-none px-3.5 text-[12px] font-medium tracking-[-0.008em] transition-colors',
                      isSelected
                        ? 'bg-[var(--surface-active)] text-[var(--on-surface)]'
                        : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]'
                    )}
                  >
                    {isSelected && (
                      <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-blue)]" />
                    )}
                    <span className="flex items-center gap-2">
                      <StatusIcon status={item.value} className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </span>
                    <span
                      className={cn(
                        'text-[10.5px] tabular-nums text-[var(--on-surface-subtle)]',
                        count === 0 && 'opacity-45'
                      )}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-col">
          <div className="flex h-6 items-center justify-between px-3.5">
            <button
              type="button"
              onClick={() => setTagsOpen((o) => !o)}
              className="cursor-pointer text-[10px] font-semibold tracking-[0.06em] text-[var(--on-surface-subtle)] uppercase transition-colors hover:text-[var(--on-surface-muted)]"
            >
              Tags
            </button>
            <div className="flex items-center gap-1 text-[var(--on-surface-subtle)]">
              <Tooltip label="Search" shortcut="Ctrl+K">
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
                >
                  <Search className="h-3 w-3" />
                </button>
              </Tooltip>
              <Tooltip label={tagsOpen ? 'Collapse Tags' : 'Expand Tags'}>
                <button
                  type="button"
                  onClick={() => setTagsOpen((o) => !o)}
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
                >
                  <ChevronRight
                    className={cn(
                      'h-3 w-3 transition-transform duration-150',
                      tagsOpen && 'rotate-90'
                    )}
                  />
                </button>
              </Tooltip>
            </div>
          </div>

          <div
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-[280ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
              tagsOpen
                ? 'grid-rows-[1fr] opacity-100'
                : 'pointer-events-none grid-rows-[0fr] opacity-0'
            )}
          >
            <div className="flex flex-col overflow-hidden">
              {tags.map((tag) => {
                const isSelected =
                  activeNav.type === 'tag' && activeNav.id === tag.id
                const color = getTagColor(tag.name)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    tabIndex={tagsOpen ? 0 : -1}
                    onClick={() => onSelectNav({ type: 'tag', id: tag.id })}
                    className={cn(
                      'relative flex h-7 cursor-pointer items-center justify-between rounded-none px-3.5 text-[12px] font-medium tracking-[-0.008em] transition-colors',
                      isSelected
                        ? 'bg-[var(--surface-active)] text-[var(--on-surface)]'
                        : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]'
                    )}
                  >
                    {isSelected && (
                      <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-blue)]" />
                    )}
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn(
                          'h-2 w-2 shrink-0 rounded-full',
                          color.dot
                        )}
                      />
                      <span className="truncate">{tag.name}</span>
                    </span>
                    <span
                      className={cn(
                        'ml-2 text-[10.5px] tabular-nums text-[var(--on-surface-subtle)]',
                        tag.noteCount === 0 && 'opacity-45'
                      )}
                    >
                      {tag.noteCount}
                    </span>
                  </button>
                )
              })}

              {tags.length === 0 && (
                <p className="px-3.5 py-1 text-[11.5px] text-[var(--on-surface-subtle)]">
                  No tags yet
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Trash */}
        <div className="mt-1 flex flex-col border-t border-[var(--border-hairline)]/70 pt-2">
          <button
            type="button"
            onClick={() => onSelectNav({ type: 'trash' })}
            className={cn(
              'relative flex h-7 cursor-pointer items-center justify-between rounded-none px-3.5 text-[12px] font-medium tracking-[-0.008em] transition-colors',
              activeNav.type === 'trash'
                ? 'bg-[var(--surface-active)] text-[var(--on-surface)]'
                : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]'
            )}
          >
            {activeNav.type === 'trash' && (
              <span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent-blue)]" />
            )}
            <span className="flex items-center gap-2">
              <Trash2 className="h-3.5 w-3.5" />
              <span>Trash</span>
            </span>
            <span
              className={cn(
                'text-[10.5px] tabular-nums text-[var(--on-surface-subtle)]',
                trashedNotesCount === 0 && 'opacity-45'
              )}
            >
              {trashedNotesCount}
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Native Actions: Import .md & Theme Toggle (h-9 aligned with EditorPane footer) */}
      <div className="flex h-9 shrink-0 items-center justify-between border-t border-[var(--border-hairline)] px-2.5">
        <Tooltip label="Import Markdown Files">
          <button
            type="button"
            onClick={() => void onImportMarkdown()}
            className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
          >
            <Upload className="h-3 w-3" />
            <span>Import .md</span>
          </button>
        </Tooltip>

        <Tooltip label={`Theme: ${themeMode}`}>
          <button
            type="button"
            onClick={() => void onCycleTheme()}
            aria-label="Toggle theme mode"
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]"
          >
            {themeMode === 'dark' ? (
              <Moon className="h-3.5 w-3.5" />
            ) : themeMode === 'light' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Monitor className="h-3.5 w-3.5" />
            )}
          </button>
        </Tooltip>
      </div>
    </aside>
  )
}
