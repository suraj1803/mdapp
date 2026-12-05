import { useState, type FormEvent } from 'react'
import {
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Pencil,
  Pin,
  PlusCircle,
  Trash2,
  X
} from 'lucide-react'
import type { Notebook, NoteStatus, Tag } from '../../../shared/types'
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
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-white/[0.06] bg-[#111215] select-none">
      {/* Compact Column Top Header */}
      <div className="flex h-11 shrink-0 items-center justify-between px-4">
        <span className="text-[13px] font-semibold tracking-tight text-[#d4d8e0]">
          mdapp
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-[#555c6b]">
          SQLite
        </span>
      </div>

      {/* Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto pb-4">
        {/* All Notes (Full-bleed active highlight) */}
        <button
          type="button"
          onClick={() => onSelectNav({ type: 'all' })}
          className={`flex w-full items-center justify-between px-4 py-2 text-[13.5px] transition ${
            activeNav.type === 'all'
              ? 'bg-[#3b4b64] font-medium text-white'
              : 'text-[#c2c7d1] hover:bg-white/[0.04] hover:text-white'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 opacity-85" />
            All Notes
          </span>
          <span
            className={`text-xs tabular-nums ${
              activeNav.type === 'all' ? 'text-[#c7d6ec]' : 'text-[#636a7a]'
            }`}
          >
            {totalNotesCount}
          </span>
        </button>

        {/* Pinned */}
        <button
          type="button"
          onClick={() => onSelectNav({ type: 'pinned' })}
          className={`flex w-full items-center justify-between px-4 py-2 text-[13.5px] transition ${
            activeNav.type === 'pinned'
              ? 'bg-[#3b4b64] font-medium text-white'
              : 'text-[#9ea5b5] hover:bg-white/[0.04] hover:text-white'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Pin className="h-3.5 w-3.5 opacity-80" />
            Pinned
          </span>
          <span
            className={`text-xs tabular-nums ${
              activeNav.type === 'pinned' ? 'text-[#c7d6ec]' : 'text-[#636a7a]'
            }`}
          >
            {pinnedNotesCount}
          </span>
        </button>

        {/* Notebooks Section */}
        <div className="mt-5">
          <div className="mb-1 flex items-center justify-between px-4">
            <span className="text-[11.5px] font-medium text-[#6f7687]">Notebooks</span>
            <button
              type="button"
              onClick={() => {
                setIsCreating((prev) => !prev)
                setNewName('')
              }}
              title="New Notebook"
              className="rounded p-0.5 text-[#7c8394] transition hover:text-white"
            >
              <PlusCircle className="h-3.5 w-3.5" />
            </button>
          </div>

          {isCreating && (
            <form onSubmit={handleCreateSubmit} className="mb-1.5 flex items-center gap-1 px-3">
              <input
                type="text"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsCreating(false)
                }}
                placeholder="Notebook name..."
                className="w-full rounded bg-[#1b1e26] px-2 py-1 text-xs text-white placeholder:text-[#5c6374] focus:ring-1 focus:ring-[#4f74a8] focus:outline-none"
              />
              <button type="submit" className="p-0.5 text-[#6aa1f8] hover:text-white">
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="p-0.5 text-[#6f7687] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          <div>
            {notebooks.map((nb) => {
              const isSelected = activeNav.type === 'notebook' && activeNav.id === nb.id
              const isEditing = editingId === nb.id

              if (isEditing) {
                return (
                  <form
                    key={nb.id}
                    onSubmit={(e) => handleRenameSubmit(e, nb.id)}
                    className="flex items-center gap-1 px-3 py-1"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      className="w-full rounded bg-[#1b1e26] px-2 py-1 text-xs text-white focus:ring-1 focus:ring-[#4f74a8] focus:outline-none"
                    />
                    <button type="submit" className="p-0.5 text-[#6aa1f8] hover:text-white">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )
              }

              return (
                <div
                  key={nb.id}
                  className={`group flex items-center justify-between px-4 py-1.5 text-[13.5px] transition ${
                    isSelected
                      ? 'bg-[#3b4b64] font-medium text-white'
                      : 'text-[#aeb4c2] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectNav({ type: 'notebook', id: nb.id })}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <Briefcase className="h-3.5 w-3.5 shrink-0 opacity-75" />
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
                      className="hidden p-0.5 text-[#9ea5b5] hover:text-white group-hover:inline-flex"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNotebook(nb.id)}
                      title="Delete"
                      className="hidden p-0.5 text-[#9ea5b5] hover:text-red-400 group-hover:inline-flex"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <span
                      className={`text-xs tabular-nums group-hover:hidden ${
                        isSelected ? 'text-[#c7d6ec]' : 'text-[#636a7a]'
                      }`}
                    >
                      {nb.noteCount}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Status Section */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setStatusOpen((o) => !o)}
            className="mb-1 flex w-full items-center justify-between px-4 text-[11.5px] font-medium text-[#6f7687] hover:text-[#9ea5b5]"
          >
            <span>Status</span>
            {statusOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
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
                    className={`flex w-full items-center justify-between px-4 py-1.5 text-[13.5px] transition ${
                      isSelected
                        ? 'bg-[#3b4b64] font-medium text-white'
                        : 'text-[#aeb4c2] hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <StatusIcon status={item.value} className="h-3.5 w-3.5" />
                      {item.label}
                    </span>
                    <span
                      className={`text-xs tabular-nums ${
                        isSelected ? 'text-[#c7d6ec]' : 'text-[#636a7a]'
                      }`}
                    >
                      {statusCounts[item.value] ?? 0}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Tags Section (Vertical list with colored dots) */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setTagsOpen((o) => !o)}
            className="mb-1 flex w-full items-center justify-between px-4 text-[11.5px] font-medium text-[#6f7687] hover:text-[#9ea5b5]"
          >
            <span>Tags</span>
            {tagsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {tagsOpen && (
            <div>
              {tags.map((tag) => {
                const isSelected = activeNav.type === 'tag' && activeNav.id === tag.id
                const color = getTagColor(tag.name)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectNav({ type: 'tag', id: tag.id })}
                    className={`flex w-full items-center justify-between px-4 py-1.5 text-[13.5px] transition ${
                      isSelected
                        ? 'bg-[#3b4b64] font-medium text-white'
                        : 'text-[#aeb4c2] hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${color.dot}`} />
                      <span className="truncate">{tag.name}</span>
                    </span>
                    <span
                      className={`ml-2 text-xs tabular-nums ${
                        isSelected ? 'text-[#c7d6ec]' : 'text-[#636a7a]'
                      }`}
                    >
                      {tag.noteCount}
                    </span>
                  </button>
                )
              })}

              {tags.length === 0 && (
                <p className="px-4 py-1 text-xs text-[#555c6b]">No tags yet</p>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
