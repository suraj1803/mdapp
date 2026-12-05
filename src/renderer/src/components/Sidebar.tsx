import { useState, type FormEvent } from 'react'
import {
  BookMarked,
  Check,
  ChevronRight,
  Inbox,
  Pencil,
  Pin,
  Plus,
  Search,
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
  const [notebooksOpen, setNotebooksOpen] = useState(true)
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
    <aside className="flex h-full w-[240px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0a0a0c] select-none">
      {/* Brand Header */}
      <div className="flex h-12 shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-6 w-6 items-center justify-center rounded-[7px] bg-gradient-to-b from-zinc-700/80 to-zinc-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.6)]">
            <span className="font-mono text-[11px] font-bold tracking-tighter text-zinc-100">
              m
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[13.5px] font-semibold tracking-[-0.02em] text-zinc-100">
              mdapp
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[10.5px] text-zinc-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
          Local
        </span>
      </div>

      {/* Dedicated Command Search Trigger */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="group flex h-8 w-full cursor-pointer items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 text-xs text-zinc-500 transition-all hover:border-white/[0.14] hover:bg-white/[0.045] hover:text-zinc-300"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-zinc-500 transition-colors group-hover:text-zinc-300" />
            <span>Quick search…</span>
          </span>
          <kbd className="kbd border-white/[0.09] bg-black/40 text-[9.5px] text-zinc-500 group-hover:text-zinc-300">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Scrollable Navigation Tree */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 pb-4">
        {/* Primary Views */}
        <div className="space-y-0.5">
          <NavRow
            active={activeNav.type === 'all'}
            icon={<Inbox className="h-[15px] w-[15px]" />}
            label="All Notes"
            count={totalNotesCount}
            onClick={() => onSelectNav({ type: 'all' })}
          />
          <NavRow
            active={activeNav.type === 'pinned'}
            icon={<Pin className="h-[14px] w-[14px]" />}
            label="Pinned"
            count={pinnedNotesCount}
            onClick={() => onSelectNav({ type: 'pinned' })}
          />
        </div>

        {/* Notebooks Section */}
        <section>
          <div className="group/sec mb-1 flex items-center justify-between px-2 py-0.5">
            <button
              type="button"
              onClick={() => setNotebooksOpen((o) => !o)}
              className="flex cursor-pointer items-center gap-1 text-[11.5px] font-medium text-zinc-500 transition-colors hover:text-zinc-300"
            >
              <ChevronRight
                className={cn(
                  'h-3 w-3 text-zinc-600 transition-transform duration-150',
                  notebooksOpen && 'rotate-90'
                )}
              />
              <span>Notebooks</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNotebooksOpen(true)
                setIsCreating((prev) => !prev)
                setNewName('')
              }}
              title="New Notebook"
              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-100"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {notebooksOpen && (
            <div className="space-y-0.5">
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
                    className="h-7 w-full rounded-md border border-white/[0.16] bg-[#111114] px-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-emerald-400 hover:bg-white/[0.06]"
                    title="Create"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
                    title="Cancel"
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
                        className="h-7 w-full rounded-md border border-white/[0.16] bg-[#111114] px-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-emerald-400 hover:bg-white/[0.06]"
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
                      'group relative flex h-8 items-center justify-between rounded-lg px-2.5 text-[13px] transition-colors',
                      isSelected
                        ? 'bg-white/[0.075] font-medium text-zinc-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                        : 'text-zinc-400 hover:bg-white/[0.035] hover:text-zinc-200'
                    )}
                  >
                    {isSelected && (
                      <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r-full bg-zinc-200" />
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectNav({ type: 'notebook', id: nb.id })}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                    >
                      <BookMarked
                        className={cn(
                          'h-[14px] w-[14px] shrink-0 transition-colors',
                          isSelected ? 'text-zinc-100' : 'text-zinc-500 group-hover:text-zinc-300'
                        )}
                      />
                      <span className="truncate">{nb.name}</span>
                    </button>

                    <div className="ml-1.5 flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(nb.id)
                          setEditingName(nb.name)
                        }}
                        title="Rename notebook"
                        className="hidden h-5 w-5 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100 group-hover:flex"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNotebook(nb.id)}
                        title="Delete notebook"
                        className="hidden h-5 w-5 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-red-500/15 hover:text-red-400 group-hover:flex"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      <span
                        className={cn(
                          'font-mono text-[11px] tabular-nums group-hover:hidden',
                          isSelected ? 'text-zinc-300' : 'text-zinc-600'
                        )}
                      >
                        {nb.noteCount}
                      </span>
                    </div>
                  </div>
                )
              })}

              {notebooks.length === 0 && !isCreating && (
                <p className="px-3 py-1 text-xs text-zinc-600">No notebooks</p>
              )}
            </div>
          )}
        </section>

        {/* Status Section */}
        <section>
          <button
            type="button"
            onClick={() => setStatusOpen((o) => !o)}
            className="mb-1 flex w-full cursor-pointer items-center gap-1 px-2 py-0.5 text-[11.5px] font-medium text-zinc-500 transition-colors hover:text-zinc-300"
          >
            <ChevronRight
              className={cn(
                'h-3 w-3 text-zinc-600 transition-transform duration-150',
                statusOpen && 'rotate-90'
              )}
            />
            <span>Status</span>
          </button>

          {statusOpen && (
            <div className="space-y-0.5">
              {STATUS_ITEMS.map((item) => {
                const count = statusCounts[item.value] ?? 0
                return (
                  <NavRow
                    key={item.value}
                    active={
                      activeNav.type === 'status' && activeNav.status === item.value
                    }
                    icon={<StatusIcon status={item.value} className="h-[14px] w-[14px]" />}
                    label={item.label}
                    count={count}
                    dimmed={count === 0}
                    onClick={() =>
                      onSelectNav({ type: 'status', status: item.value })
                    }
                  />
                )
              })}
            </div>
          )}
        </section>

        {/* Tags Section */}
        <section>
          <button
            type="button"
            onClick={() => setTagsOpen((o) => !o)}
            className="mb-1 flex w-full cursor-pointer items-center gap-1 px-2 py-0.5 text-[11.5px] font-medium text-zinc-500 transition-colors hover:text-zinc-300"
          >
            <ChevronRight
              className={cn(
                'h-3 w-3 text-zinc-600 transition-transform duration-150',
                tagsOpen && 'rotate-90'
              )}
            />
            <span>Tags</span>
          </button>

          {tagsOpen && (
            <div className="space-y-0.5">
              {tags.map((tag) => {
                const color = getTagColor(tag.name)
                return (
                  <NavRow
                    key={tag.id}
                    active={activeNav.type === 'tag' && activeNav.id === tag.id}
                    icon={
                      <span className="flex h-[14px] w-[14px] items-center justify-center">
                        <span
                          className={cn(
                            'h-2 w-2 rounded-full ring-2 ring-white/[0.06]',
                            color.dot
                          )}
                        />
                      </span>
                    }
                    label={tag.name}
                    count={tag.noteCount}
                    onClick={() => onSelectNav({ type: 'tag', id: tag.id })}
                  />
                )
              })}

              {tags.length === 0 && (
                <p className="px-3 py-1 text-xs text-zinc-600">No tags yet</p>
              )}
            </div>
          )}
        </section>
      </nav>
    </aside>
  )
}

interface NavRowProps {
  active: boolean
  icon: React.ReactNode
  label: string
  count: number
  dimmed?: boolean
  onClick: () => void
}

function NavRow({ active, icon, label, count, dimmed, onClick }: NavRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative flex h-8 w-full cursor-pointer items-center justify-between rounded-lg px-2.5 text-[13px] transition-colors',
        active
          ? 'bg-white/[0.075] font-medium text-zinc-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
          : 'text-zinc-400 hover:bg-white/[0.035] hover:text-zinc-200',
        dimmed && !active && 'opacity-55 hover:opacity-90'
      )}
    >
      {active && (
        <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r-full bg-zinc-200" />
      )}

      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={cn(
            'shrink-0 transition-colors',
            active ? 'text-zinc-100' : 'text-zinc-500 group-hover:text-zinc-300'
          )}
        >
          {icon}
        </span>
        <span className="truncate">{label}</span>
      </span>

      <span
        className={cn(
          'ml-2 font-mono text-[11px] tabular-nums',
          active ? 'text-zinc-300' : 'text-zinc-600'
        )}
      >
        {count}
      </span>
    </button>
  )
}
