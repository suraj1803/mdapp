import { useState, type FormEvent } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderPlus,
  Pencil,
  Pin,
  Search,
  Trash2,
  X
} from 'lucide-react'
import type { Notebook, NoteStatus, Tag } from '../../../shared/types'
import { cn } from '../lib/utils'
import { getTagColor, STATUS_ITEMS } from '../utils/colors'
import { StatusIcon } from './EditorPane'
import { Button } from './ui/button'
import { Input } from './ui/input'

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
    <aside className="flex h-full w-[232px] shrink-0 flex-col border-r border-white/[0.085] bg-[#09090b] select-none">
      {/* Brand Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.085] px-3.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md border border-white/[0.12] bg-[#141417] font-mono text-[11px] font-semibold text-zinc-100">
            M
          </span>
          <span className="text-[13.5px] font-semibold tracking-tight text-zinc-100">
            mdapp
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Command Palette (Ctrl+K)"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.09] bg-[#111114] px-2 py-1 text-[11px] text-zinc-400 transition-colors hover:border-white/[0.18] hover:text-zinc-100"
        >
          <Search className="h-3 w-3" />
          <kbd className="font-mono text-[10px] text-zinc-500">Ctrl K</kbd>
        </button>
      </div>

      {/* Signature chanhdai.com diagonal-hatched architectural band */}
      <div className="hatched-strip h-2.5 shrink-0 border-b border-white/[0.085]" />

      {/* Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto">
        {/* Library */}
        <div className="space-y-0.5 border-b border-white/[0.085] p-2">
          <button
            type="button"
            onClick={() => onSelectNav({ type: 'all' })}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
              activeNav.type === 'all'
                ? 'bg-zinc-900 font-medium text-zinc-50 ring-1 ring-white/[0.09]'
                : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100'
            )}
          >
            <span className="flex items-center gap-2">
              <FileText className="h-3.5 w-3.5" />
              All Notes
            </span>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500">
              {totalNotesCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectNav({ type: 'pinned' })}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
              activeNav.type === 'pinned'
                ? 'bg-zinc-900 font-medium text-zinc-50 ring-1 ring-white/[0.09]'
                : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100'
            )}
          >
            <span className="flex items-center gap-2">
              <Pin className="h-3.5 w-3.5" />
              Pinned
            </span>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500">
              {pinnedNotesCount}
            </span>
          </button>
        </div>

        {/* Notebooks */}
        <div className="border-b border-white/[0.085] p-2">
          <div className="mb-1 flex items-center justify-between px-2 py-0.5">
            <span className="font-mono text-[10px] font-medium tracking-wider text-zinc-500 uppercase">
              Notebooks
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setIsCreating((prev) => !prev)
                setNewName('')
              }}
              title="New Notebook"
              className="h-5 w-5 text-zinc-500 hover:text-zinc-100"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </Button>
          </div>

          {isCreating && (
            <form onSubmit={handleCreateSubmit} className="mb-1.5 flex items-center gap-1 px-1">
              <Input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsCreating(false)
                }}
                placeholder="Notebook name..."
                className="h-7 text-xs"
              />
              <Button type="submit" variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-emerald-400">
                <Check className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsCreating(false)}
                className="h-7 w-7 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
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
                    <Input
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      className="h-7 text-xs"
                    />
                    <Button type="submit" variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  </form>
                )
              }

              return (
                <div
                  key={nb.id}
                  className={cn(
                    'group flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                    isSelected
                      ? 'bg-zinc-900 font-medium text-zinc-50 ring-1 ring-white/[0.09]'
                      : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectNav({ type: 'notebook', id: nb.id })}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    <span className="truncate">{nb.name}</span>
                  </button>

                  <div className="ml-1 flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(nb.id)
                        setEditingName(nb.name)
                      }}
                      title="Rename"
                      className="hidden cursor-pointer rounded p-0.5 text-zinc-400 hover:text-zinc-100 group-hover:inline-flex"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNotebook(nb.id)}
                      title="Delete"
                      className="hidden cursor-pointer rounded p-0.5 text-zinc-400 hover:text-red-400 group-hover:inline-flex"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500 group-hover:hidden">
                      {nb.noteCount}
                    </span>
                  </div>
                </div>
              )
            })}

            {notebooks.length === 0 && !isCreating && (
              <p className="px-2.5 py-1 text-xs text-zinc-600">No notebooks</p>
            )}
          </div>
        </div>

        {/* Status */}
        <div className="border-b border-white/[0.085] p-2">
          <button
            type="button"
            onClick={() => setStatusOpen((o) => !o)}
            className="mb-1 flex w-full cursor-pointer items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-zinc-500 uppercase hover:text-zinc-300"
          >
            {statusOpen ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <span>Status</span>
          </button>

          {statusOpen && (
            <div className="space-y-0.5">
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
                      'flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                      isSelected
                        ? 'bg-zinc-900 font-medium text-zinc-50 ring-1 ring-white/[0.09]'
                        : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <StatusIcon status={item.value} className="h-3.5 w-3.5" />
                      {item.label}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                      {statusCounts[item.value] ?? 0}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Tags */}
        <div className="p-2">
          <button
            type="button"
            onClick={() => setTagsOpen((o) => !o)}
            className="mb-1 flex w-full cursor-pointer items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-zinc-500 uppercase hover:text-zinc-300"
          >
            {tagsOpen ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <span>Tags</span>
          </button>

          {tagsOpen && (
            <div className="space-y-0.5">
              {tags.map((tag) => {
                const isSelected = activeNav.type === 'tag' && activeNav.id === tag.id
                const color = getTagColor(tag.name)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectNav({ type: 'tag', id: tag.id })}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                      isSelected
                        ? 'bg-zinc-900 font-medium text-zinc-50 ring-1 ring-white/[0.09]'
                        : 'text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', color.dot)} />
                      <span className="truncate">{tag.name}</span>
                    </span>
                    <span className="ml-2 font-mono text-[11px] tabular-nums text-zinc-500">
                      {tag.noteCount}
                    </span>
                  </button>
                )
              })}

              {tags.length === 0 && (
                <p className="px-2.5 py-1 text-xs text-zinc-600">No tags yet</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Subtle architectural footer */}
      <div className="flex h-8 shrink-0 items-center justify-between border-t border-white/[0.085] px-3.5 font-mono text-[10px] text-zinc-600">
        <span>SQLite · WAL</span>
        <span>v0.1</span>
      </div>
    </aside>
  )
}
