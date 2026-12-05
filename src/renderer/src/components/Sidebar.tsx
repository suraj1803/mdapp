import { useState, type FormEvent } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileCode2,
  FileText,
  Folder,
  Pencil,
  Pin,
  PlusCircle,
  Search,
  Settings,
  Trash2,
  X
} from 'lucide-react'
import type { Notebook, NoteStatus, Tag } from '../../../shared/types'
import { cn } from '../lib/utils'
import { getTagColor, STATUS_ITEMS } from '../utils/colors'
import { StatusIcon } from './EditorPane'

export type ActiveNav =
  | { type: 'all' }
  | { type: 'pinned' }
  | { type: 'notebook'; id: string }
  | { type: 'status'; status: NoteStatus }
  | { type: 'tag'; id: string }

interface SidebarProps {
  notebooks: Notebook[]
  tags: Tag[]
  totalNotesCount: number
  pinnedNotesCount: number
  statusCounts: Record<NoteStatus, number>
  activeNav: ActiveNav
  onSelectNav: (nav: ActiveNav) => void
  onOpenCommandPalette: () => void
  onCreateNotebook: (name: string) => Promise<void>
  onRenameNotebook: (id: string, name: string) => Promise<void>
  onDeleteNotebook: (id: string) => Promise<void>
}

export function Sidebar({
  notebooks,
  tags,
  totalNotesCount,
  pinnedNotesCount,
  statusCounts,
  activeNav,
  onSelectNav,
  onOpenCommandPalette,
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
    <aside className="flex h-full w-52 shrink-0 flex-col border-r border-[#232329] bg-[#111114] select-none">
      {/* Brand + Settings */}
      <div className="flex h-11 shrink-0 items-center justify-between px-3.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#232329] bg-[#23232B] text-[#ECECEF]">
            <FileCode2 className="h-3.5 w-3.5" />
          </span>
          <span className="text-[13px] font-semibold text-[#ECECEF]">
            QuillMark
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Command Palette"
          title="Command Palette (Ctrl+K)"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[#9A9AA4] transition-colors hover:bg-[#1C1C22] hover:text-[#ECECEF]"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Sections */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-2 pb-4">
        {/* Primary */}
        <nav aria-label="Primary collections" className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => onSelectNav({ type: 'all' })}
            className={cn(
              'flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-[13px] font-medium transition-colors',
              activeNav.type === 'all'
                ? 'bg-[#23232B] text-[#ECECEF]'
                : 'text-[#9A9AA4] hover:bg-[#1C1C22] hover:text-[#ECECEF]'
            )}
          >
            <span className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#60A5FA]" />
              <span>All Notes</span>
            </span>
            <span className="text-[11.5px] tabular-nums text-[#9A9AA4]">
              {totalNotesCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectNav({ type: 'pinned' })}
            className={cn(
              'flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-[13px] font-medium transition-colors',
              activeNav.type === 'pinned'
                ? 'bg-[#23232B] text-[#ECECEF]'
                : 'text-[#9A9AA4] hover:bg-[#1C1C22] hover:text-[#ECECEF]'
            )}
          >
            <span className="flex items-center gap-2">
              <Pin className="h-4 w-4" />
              <span>Pinned</span>
            </span>
            <span className="text-[11.5px] tabular-nums text-[#7C7C86]">
              {pinnedNotesCount}
            </span>
          </button>
        </nav>

        {/* Notebooks */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between px-2.5 py-1">
            <span className="text-[11.5px] text-[#7C7C86]">Notebooks</span>
            <div className="flex items-center gap-1.5 text-[#9A9AA4]">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Search (Ctrl+K)"
                className="cursor-pointer hover:text-[#ECECEF]"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreating((prev) => !prev)
                  setNewName('')
                }}
                title="New Notebook"
                className="cursor-pointer hover:text-[#ECECEF]"
              >
                <PlusCircle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {isCreating && (
            <form
              onSubmit={handleCreateSubmit}
              className="mb-1 flex items-center gap-1 px-1"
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
                className="h-7 w-full rounded border border-[#232329] bg-[#19191E] px-2 text-xs text-[#ECECEF] placeholder:text-[#7C7C86] focus:border-[#60A5FA]/60 focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer p-0.5 text-[#60A5FA] hover:text-white"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="cursor-pointer p-0.5 text-[#7C7C86] hover:text-white"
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
                    className="h-7 w-full rounded border border-[#232329] bg-[#19191E] px-2 text-xs text-[#ECECEF] focus:border-[#60A5FA]/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer p-0.5 text-[#60A5FA] hover:text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              )
            }

            return (
              <div
                key={nb.id}
                className={cn(
                  'group flex items-center justify-between rounded px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                  isSelected
                    ? 'bg-[#23232B] text-[#ECECEF]'
                    : 'text-[#9A9AA4] hover:bg-[#1C1C22] hover:text-[#ECECEF]'
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectNav({ type: 'notebook', id: nb.id })}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <Folder className="h-4 w-4 shrink-0" />
                  <span className="truncate">{nb.name}</span>
                </button>

                <div className="ml-1 flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(nb.id)
                      setEditingName(nb.name)
                    }}
                    title="Rename"
                    className="hidden cursor-pointer p-0.5 text-[#9A9AA4] hover:text-[#ECECEF] group-hover:inline-flex"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNotebook(nb.id)}
                    title="Delete"
                    className="hidden cursor-pointer p-0.5 text-[#9A9AA4] hover:text-[#F87171] group-hover:inline-flex"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                  <span className="text-[11.5px] tabular-nums text-[#7C7C86] group-hover:hidden">
                    {nb.noteCount}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Status */}
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => setStatusOpen((o) => !o)}
            className="flex w-full cursor-pointer items-center justify-between px-2.5 py-1 text-[11.5px] text-[#7C7C86] hover:text-[#9A9AA4]"
          >
            <span>Status</span>
            {statusOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#9A9AA4]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#9A9AA4]" />
            )}
          </button>

          {statusOpen &&
            STATUS_ITEMS.map((item) => {
              const isSelected =
                activeNav.type === 'status' && activeNav.status === item.value
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() =>
                    onSelectNav({ type: 'status', status: item.value })
                  }
                  className={cn(
                    'flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                    isSelected
                      ? 'bg-[#23232B] text-[#ECECEF]'
                      : 'text-[#9A9AA4] hover:bg-[#1C1C22] hover:text-[#ECECEF]'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <StatusIcon status={item.value} className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                  <span className="text-[11.5px] tabular-nums text-[#7C7C86]">
                    {statusCounts[item.value] ?? 0}
                  </span>
                </button>
              )
            })}
        </div>

        {/* Tags (subtle rounded-sm squares from QuillMark) */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between px-2.5 py-1">
            <span className="text-[11.5px] text-[#7C7C86]">Tags</span>
            <div className="flex items-center gap-1.5 text-[#9A9AA4]">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Search (Ctrl+K)"
                className="cursor-pointer hover:text-[#ECECEF]"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTagsOpen((o) => !o)}
                className="cursor-pointer hover:text-[#ECECEF]"
              >
                {tagsOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {tagsOpen && (
            <>
              {tags.map((tag) => {
                const isSelected =
                  activeNav.type === 'tag' && activeNav.id === tag.id
                const color = getTagColor(tag.name)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectNav({ type: 'tag', id: tag.id })}
                    className={cn(
                      'flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                      isSelected
                        ? 'bg-[#23232B] text-[#ECECEF]'
                        : 'text-[#9A9AA4] hover:bg-[#1C1C22] hover:text-[#ECECEF]'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={cn('h-2 w-2 shrink-0 rounded-sm', color.dot)}
                      />
                      <span className="truncate">{tag.name}</span>
                    </span>
                    <span className="ml-2 text-[11.5px] tabular-nums text-[#7C7C86]">
                      {tag.noteCount}
                    </span>
                  </button>
                )
              })}

              {tags.length === 0 && (
                <p className="px-2.5 py-1 text-xs text-[#7C7C86]">No tags yet</p>
              )}
            </>
          )}
        </div>
      </div>
    </aside>
  )
}
