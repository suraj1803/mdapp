import { useState, type FormEvent } from 'react'
import {
  Book,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Menu,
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
import { STATUS_ITEMS } from '../utils/colors'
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
    <aside className="flex h-full w-[212px] shrink-0 flex-col border-r border-[#242428] bg-[#121214] select-none">
      {/* Top Bar */}
      <div className="flex h-10 shrink-0 items-center justify-between px-3">
        <div className="flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/80 text-[10px] font-bold text-white">
            m
          </span>
          <span className="text-[13px] font-medium text-[#8b8e98]">mdapp</span>
        </div>

        <div className="flex items-center gap-1.5 text-[#8b8e98]">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Command Palette (Ctrl+K)"
            className="cursor-pointer rounded p-1 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <Menu className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Quick Actions (Ctrl+K)"
            className="cursor-pointer rounded p-1 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Nav */}
      <div className="flex-1 overflow-y-auto pt-1 pb-3">
        {/* All Notes */}
        <button
          type="button"
          onClick={() => onSelectNav({ type: 'all' })}
          className={cn(
            'flex h-8 w-full cursor-pointer items-center justify-between px-3 text-[13px] transition-colors',
            activeNav.type === 'all'
              ? 'bg-[#384a66] font-medium text-white'
              : 'text-[#c4c7cf] hover:bg-white/[0.04] hover:text-white'
          )}
        >
          <span className="flex items-center gap-2.5">
            <FileText className="h-3.5 w-3.5 opacity-85" />
            <span>All Notes</span>
          </span>
          <span
            className={cn(
              'text-[11.5px] tabular-nums',
              activeNav.type === 'all' ? 'text-[#c9d7ed]' : 'text-[#6a6d76]'
            )}
          >
            {totalNotesCount}
          </span>
        </button>

        {/* Pinned */}
        <button
          type="button"
          onClick={() => onSelectNav({ type: 'pinned' })}
          className={cn(
            'flex h-8 w-full cursor-pointer items-center justify-between px-3 text-[13px] transition-colors',
            activeNav.type === 'pinned'
              ? 'bg-[#384a66] font-medium text-white'
              : 'text-[#a3a7b2] hover:bg-white/[0.04] hover:text-white'
          )}
        >
          <span className="flex items-center gap-2.5">
            <Pin className="h-3.5 w-3.5 opacity-75" />
            <span>Pinned</span>
          </span>
          <span
            className={cn(
              'text-[11.5px] tabular-nums',
              activeNav.type === 'pinned' ? 'text-[#c9d7ed]' : 'text-[#6a6d76]'
            )}
          >
            {pinnedNotesCount}
          </span>
        </button>

        {/* Notebooks */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between px-3">
            <span className="text-[11.5px] font-medium text-[#6d7078]">
              Notebooks
            </span>
            <div className="flex items-center gap-1 text-[#7e828c]">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Search (Ctrl+K)"
                className="cursor-pointer rounded p-0.5 hover:text-white"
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
                className="cursor-pointer rounded p-0.5 hover:text-white"
              >
                <PlusCircle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {isCreating && (
            <form
              onSubmit={handleCreateSubmit}
              className="mb-1.5 flex items-center gap-1 px-2.5"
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
                className="h-7 w-full rounded border border-[#3a3d47] bg-[#1a1b1f] px-2 text-xs text-white placeholder:text-[#666973] focus:border-[#5b93e6] focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer p-0.5 text-[#5b93e6] hover:text-white"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="cursor-pointer p-0.5 text-[#6d7078] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          <div>
            {notebooks.map((nb) => {
              const isSelected =
                activeNav.type === 'notebook' && activeNav.id === nb.id
              const isEditing = editingId === nb.id

              if (isEditing) {
                return (
                  <form
                    key={nb.id}
                    onSubmit={(e) => handleRenameSubmit(e, nb.id)}
                    className="flex items-center gap-1 px-2.5 py-1"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      className="h-7 w-full rounded border border-[#3a3d47] bg-[#1a1b1f] px-2 text-xs text-white focus:border-[#5b93e6] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="cursor-pointer p-0.5 text-[#5b93e6] hover:text-white"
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
                    'group flex h-8 items-center justify-between px-3 text-[13px] transition-colors',
                    isSelected
                      ? 'bg-[#384a66] font-medium text-white'
                      : 'text-[#aeb2bc] hover:bg-white/[0.04] hover:text-white'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectNav({ type: 'notebook', id: nb.id })}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 pl-1 text-left"
                  >
                    <Book className="h-3.5 w-3.5 shrink-0 opacity-75" />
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
                      className="hidden cursor-pointer p-0.5 text-[#9ea3ae] hover:text-white group-hover:inline-flex"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNotebook(nb.id)}
                      title="Delete"
                      className="hidden cursor-pointer p-0.5 text-[#9ea3ae] hover:text-rose-400 group-hover:inline-flex"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <span
                      className={cn(
                        'text-[11.5px] tabular-nums group-hover:hidden',
                        isSelected ? 'text-[#c9d7ed]' : 'text-[#6a6d76]'
                      )}
                    >
                      {nb.noteCount}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Status */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setStatusOpen((o) => !o)}
            className="mb-1 flex w-full cursor-pointer items-center justify-between px-3 text-[11.5px] font-medium text-[#6d7078] hover:text-[#9ea3ae]"
          >
            <span>Status</span>
            {statusOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>

          {statusOpen && (
            <div>
              {STATUS_ITEMS.map((item) => {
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
                      'flex h-8 w-full cursor-pointer items-center justify-between px-3 text-[13px] transition-colors',
                      isSelected
                        ? 'bg-[#384a66] font-medium text-white'
                        : 'text-[#aeb2bc] hover:bg-white/[0.04] hover:text-white'
                    )}
                  >
                    <span className="flex items-center gap-2.5 pl-0.5">
                      <StatusIcon status={item.value} className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </span>
                    <span
                      className={cn(
                        'text-[11.5px] tabular-nums',
                        isSelected ? 'text-[#c9d7ed]' : 'text-[#6a6d76]'
                      )}
                    >
                      {statusCounts[item.value] ?? 0}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Tags */}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between px-3">
            <span className="text-[11.5px] font-medium text-[#6d7078]">Tags</span>
            <div className="flex items-center gap-1 text-[#7e828c]">
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Search (Ctrl+K)"
                className="cursor-pointer rounded p-0.5 hover:text-white"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTagsOpen((o) => !o)}
                className="cursor-pointer rounded p-0.5 hover:text-white"
              >
                {tagsOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {tagsOpen && (
            <div>
              {tags.map((tag) => {
                const isSelected =
                  activeNav.type === 'tag' && activeNav.id === tag.id
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectNav({ type: 'tag', id: tag.id })}
                    className={cn(
                      'flex h-8 w-full cursor-pointer items-center justify-between px-3 text-[13px] transition-colors',
                      isSelected
                        ? 'bg-[#384a66] font-medium text-white'
                        : 'text-[#aeb2bc] hover:bg-white/[0.04] hover:text-white'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5 pl-0.5">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#6e727d] bg-[#262830]" />
                      <span className="truncate">{tag.name}</span>
                    </span>
                    <span
                      className={cn(
                        'ml-2 text-[11.5px] tabular-nums',
                        isSelected ? 'text-[#c9d7ed]' : 'text-[#6a6d76]'
                      )}
                    >
                      {tag.noteCount}
                    </span>
                  </button>
                )
              })}

              {tags.length === 0 && (
                <p className="px-3.5 py-1 text-xs text-[#5d6069]">No tags yet</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sync/Local Bar */}
      <div className="flex h-8 shrink-0 items-center justify-between border-t border-[#242428] px-3 text-[10.5px] text-[#5e616a]">
        <span>Local SQLite</span>
        <span>WAL</span>
      </div>
    </aside>
  )
}
