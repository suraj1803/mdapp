import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  BookOpen,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Tag as TagIcon,
  Trash2,
  X
} from 'lucide-react'
import type { Note, Notebook, NoteFilter, Tag } from '../../shared/types'
import { Sidebar, type ActiveNav } from './components/Sidebar'
import { NoteList } from './components/NoteList'

export default function App() {
  const [notebooks, setNotebooks] = useState<Notebook[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [totalNotesCount, setTotalNotesCount] = useState(0)
  const [pinnedNotesCount, setPinnedNotesCount] = useState(0)

  const [activeNav, setActiveNav] = useState<ActiveNav>({ type: 'all' })
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftBody, setDraftBody] = useState('')
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [newTagInput, setNewTagInput] = useState('')

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Debounce search query so SQLite isn't queried on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 180)
    return () => clearTimeout(t)
  }, [searchInput])

  const activeFilter = useMemo<NoteFilter>(() => {
    const filter: NoteFilter = {}
    if (activeNav.type === 'pinned') filter.pinnedOnly = true
    if (activeNav.type === 'notebook') filter.notebookId = activeNav.id
    if (activeNav.type === 'tag') filter.tagId = activeNav.id
    if (debouncedSearch.trim()) filter.search = debouncedSearch.trim()
    return filter
  }, [activeNav, debouncedSearch])

  const refreshData = useCallback(
    async (preferNoteId?: string | null) => {
      const [nbList, tagList, filteredNotes, allNotes] = await Promise.all([
        window.api.listNotebooks(),
        window.api.listTags(),
        window.api.listNotes(activeFilter),
        window.api.listNotes()
      ])

      setNotebooks(nbList)
      setTags(tagList)
      setNotes(filteredNotes)
      setTotalNotesCount(allNotes.length)
      setPinnedNotesCount(allNotes.filter((n) => n.isPinned).length)

      setSelectedNoteId((currentId) => {
        const target = preferNoteId !== undefined ? preferNoteId : currentId
        if (target && filteredNotes.some((n) => n.id === target)) {
          return target
        }
        return filteredNotes[0]?.id ?? null
      })
    },
    [activeFilter]
  )

  useEffect(() => {
    refreshData()
  }, [refreshData])

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  )

  // Sync draft editor fields whenever selected note changes
  useEffect(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    if (selectedNote) {
      setDraftTitle(selectedNote.title)
      setDraftBody(selectedNote.body)
      setSaveState('saved')
    } else {
      setDraftTitle('')
      setDraftBody('')
      setSaveState('idle')
    }
    setNewTagInput('')
  }, [selectedNote?.id])

  const scheduleAutoSave = useCallback(
    (noteId: string, title: string, body: string) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      setSaveState('saving')

      saveTimerRef.current = setTimeout(async () => {
        const updated = await window.api.updateNote(noteId, { title, body })
        setNotes((prev) =>
          prev.map((n) => (n.id === updated.id ? updated : n))
        )
        setSaveState('saved')
      }, 400)
    },
    []
  )

  // Cleanup pending timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  const sectionTitle = useMemo(() => {
    if (activeNav.type === 'all') return 'All Notes'
    if (activeNav.type === 'pinned') return 'Pinned'
    if (activeNav.type === 'notebook') {
      return notebooks.find((nb) => nb.id === activeNav.id)?.name ?? 'Notebook'
    }
    const tag = tags.find((t) => t.id === activeNav.id)
    return tag ? `#${tag.name}` : 'Tag'
  }, [activeNav, notebooks, tags])

  async function handleCreateNotebook(name: string) {
    const nb = await window.api.createNotebook(name)
    setActiveNav({ type: 'notebook', id: nb.id })
    await refreshData()
  }

  async function handleRenameNotebook(id: string, name: string) {
    await window.api.renameNotebook(id, name)
    await refreshData()
  }

  async function handleDeleteNotebook(id: string) {
    await window.api.deleteNotebook(id)
    if (activeNav.type === 'notebook' && activeNav.id === id) {
      setActiveNav({ type: 'all' })
    }
    await refreshData()
  }

  async function handleCreateNote() {
    const notebookId = activeNav.type === 'notebook' ? activeNav.id : notebooks[0]?.id ?? null
    const created = await window.api.createNote({
      notebookId,
      title: 'Untitled Note',
      body: ''
    })
    if (activeNav.type === 'pinned' || activeNav.type === 'tag') {
      setActiveNav({ type: 'all' })
    }
    await refreshData(created.id)
  }

  async function handleDeleteNote(id: string) {
    await window.api.deleteNote(id)
    await refreshData(null)
  }

  async function handleTogglePin(note: Note) {
    await window.api.updateNote(note.id, { isPinned: !note.isPinned })
    await refreshData(note.id)
  }

  async function handleChangeNotebook(note: Note, notebookId: string | null) {
    await window.api.updateNote(note.id, { notebookId })
    await refreshData(note.id)
  }

  async function handleAddTag(e: FormEvent) {
    e.preventDefault()
    if (!selectedNote || !newTagInput.trim()) return
    await window.api.addTagToNote(selectedNote.id, newTagInput)
    setNewTagInput('')
    await refreshData(selectedNote.id)
  }

  async function handleRemoveTag(noteId: string, tagId: string) {
    await window.api.removeTagFromNote(noteId, tagId)
    await refreshData(noteId)
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--surface-0)] text-[var(--text-primary)]">
      {/* Compact Top Workspace Bar */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-1)] px-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            className="rounded-md p-1.5 text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-white"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-500/15 text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">mdapp</span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="max-w-36 truncate text-xs font-medium text-[var(--text-secondary)]">
              {sectionTitle}
            </span>
          </div>
        </div>

        {/* Centered Command-Style Search Pill */}
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search notes by title or content..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] py-1.5 pr-7 pl-8 text-xs text-white placeholder:text-[var(--text-muted)] transition focus:border-amber-500/50 focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 text-[var(--text-muted)] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleCreateNote}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          New Note
        </button>
      </header>

      {/* 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <Sidebar
            notebooks={notebooks}
            tags={tags}
            totalNotesCount={totalNotesCount}
            pinnedNotesCount={pinnedNotesCount}
            activeNav={activeNav}
            onSelectNav={setActiveNav}
            onCreateNotebook={handleCreateNotebook}
            onRenameNotebook={handleRenameNotebook}
            onDeleteNotebook={handleDeleteNotebook}
          />
        )}

        <NoteList
          notes={notes}
          selectedNoteId={selectedNoteId}
          sectionTitle={sectionTitle}
          searchQuery={debouncedSearch}
          onSelectNote={setSelectedNoteId}
          onCreateNote={handleCreateNote}
        />

        {/* Right Pane: Functional Editor Shell (upgraded to CodeMirror + Preview in Milestone 5) */}
        <main className="flex min-w-0 flex-1 flex-col bg-[var(--surface-0)]">
          {selectedNote ? (
            <>
              {/* Note Metadata Header */}
              <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-1)]/60 px-6 py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => {
                      const next = e.target.value
                      setDraftTitle(next)
                      scheduleAutoSave(selectedNote.id, next, draftBody)
                    }}
                    placeholder="Untitled Note"
                    className="min-w-0 flex-1 bg-transparent text-xl font-semibold tracking-tight text-white placeholder:text-[var(--text-muted)] focus:outline-none"
                  />

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="mr-1 text-[11px] text-[var(--text-muted)]">
                      {saveState === 'saving' ? (
                        'Saving...'
                      ) : saveState === 'saved' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400/90">
                          <Check className="h-3 w-3" /> Saved
                        </span>
                      ) : null}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleTogglePin(selectedNote)}
                      title={selectedNote.isPinned ? 'Unpin note' : 'Pin note'}
                      className={`rounded-md border p-1.5 transition ${
                        selectedNote.isPinned
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteNote(selectedNote.id)}
                      title="Delete note"
                      className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Notebook Selector & Tag Chips */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-0)] px-2 py-1 text-[var(--text-secondary)]">
                    <BookOpen className="h-3 w-3 text-amber-400" />
                    <select
                      value={selectedNote.notebookId ?? ''}
                      onChange={(e) =>
                        handleChangeNotebook(
                          selectedNote,
                          e.target.value || null
                        )
                      }
                      className="bg-transparent text-xs text-[var(--text-primary)] focus:outline-none"
                    >
                      <option value="" className="bg-zinc-900">
                        No Notebook
                      </option>
                      {notebooks.map((nb) => (
                        <option key={nb.id} value={nb.id} className="bg-zinc-900">
                          {nb.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedNote.tags.map((tag) => (
                      <span
                        key={tag.id}
                        className="inline-flex items-center gap-1 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[11px] text-indigo-200"
                      >
                        #{tag.name}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(selectedNote.id, tag.id)}
                          className="rounded-full hover:text-white"
                          title={`Remove #${tag.name}`}
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}

                    <form onSubmit={handleAddTag} className="inline-flex items-center">
                      <div className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--border-subtle)] px-2 py-0.5 focus-within:border-indigo-400/60">
                        <TagIcon className="h-2.5 w-2.5 text-[var(--text-muted)]" />
                        <input
                          type="text"
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          placeholder="add tag..."
                          className="w-20 bg-transparent text-[11px] text-white placeholder:text-[var(--text-muted)] focus:outline-none"
                        />
                      </div>
                    </form>
                  </div>
                </div>
              </div>

              {/* Plain Monospace Body (Milestone 5 replaces this with CodeMirror 6 + Live Preview) */}
              <textarea
                value={draftBody}
                onChange={(e) => {
                  const next = e.target.value
                  setDraftBody(next)
                  scheduleAutoSave(selectedNote.id, draftTitle, next)
                }}
                placeholder="Write Markdown here..."
                spellCheck={false}
                className="flex-1 resize-none bg-transparent p-6 font-mono text-sm leading-7 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <Sparkles className="h-9 w-9 text-amber-400/60" />
              <h2 className="mt-3 text-base font-medium text-white">
                Select or create a note
              </h2>
              <p className="mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                Your notes are stored locally in SQLite and auto-save as you type.
              </p>
              <button
                type="button"
                onClick={handleCreateNote}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Note
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
