import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  Note,
  Notebook,
  NoteFilter,
  NoteStatus,
  Tag,
  ThemeMode
} from '../../shared/types'
import { Sidebar, type ActiveNav } from './components/Sidebar'
import { NoteList, type NoteSortOrder } from './components/NoteList'
import { EditorPane, type EditorViewMode } from './components/EditorPane'
import { CommandPalette } from './components/CommandPalette'
import { ResizeHandle } from './components/ui/resize-handle'
import { STATUS_ITEMS } from './utils/colors'

const EMPTY_STATUS_COUNTS: Record<NoteStatus, number> = {
  none: 0,
  active: 0,
  on_hold: 0,
  completed: 0,
  dropped: 0
}

function loadSavedNav(): ActiveNav {
  try {
    const raw = localStorage.getItem('quillmark:active-nav')
    if (!raw) return { type: 'all' }
    const parsed = JSON.parse(raw) as Partial<ActiveNav>
    if (
      parsed.type === 'all' ||
      parsed.type === 'pinned' ||
      parsed.type === 'trash'
    ) {
      return { type: parsed.type }
    }
    if (
      (parsed.type === 'notebook' || parsed.type === 'tag') &&
      typeof parsed.id === 'string' &&
      parsed.id.length > 0
    ) {
      return { type: parsed.type, id: parsed.id }
    }
    if (
      parsed.type === 'status' &&
      (parsed.status === 'none' ||
        parsed.status === 'active' ||
        parsed.status === 'on_hold' ||
        parsed.status === 'completed' ||
        parsed.status === 'dropped')
    ) {
      return { type: 'status', status: parsed.status }
    }
  } catch {
    // Ignore corrupted storage
  }
  return { type: 'all' }
}

export default function App() {
  const [notebooks, setNotebooks] = useState<Notebook[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [allNotes, setAllNotes] = useState<Note[]>([])
  const [totalNotesCount, setTotalNotesCount] = useState(0)
  const [pinnedNotesCount, setPinnedNotesCount] = useState(0)
  const [trashedNotesCount, setTrashedNotesCount] = useState(0)
  const [statusCounts, setStatusCounts] =
    useState<Record<NoteStatus, number>>(EMPTY_STATUS_COUNTS)

  const [activeNav, setActiveNav] = useState<ActiveNav>(loadSavedNav)
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem('quillmark:sidebar-open')
    return saved === null ? true : saved === 'true'
  })
  const [isResizing, setIsResizing] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('quillmark:sidebar-width'))
    return saved >= 160 && saved <= 360 ? saved : 208
  })
  const [noteListWidth, setNoteListWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('quillmark:notelist-width'))
    return saved >= 220 && saved <= 480 ? saved : 288
  })
  const [zenMode, setZenMode] = useState<boolean>(() => {
    return localStorage.getItem('quillmark:zen-mode') === 'true'
  })

  useEffect(() => {
    localStorage.setItem('quillmark:active-nav', JSON.stringify(activeNav))
  }, [activeNav])

  useEffect(() => {
    localStorage.setItem('quillmark:sidebar-open', String(sidebarOpen))
  }, [sidebarOpen])

  useEffect(() => {
    localStorage.setItem('quillmark:zen-mode', String(zenMode))
  }, [zenMode])

  useEffect(() => {
    localStorage.setItem('quillmark:sidebar-width', String(sidebarWidth))
  }, [sidebarWidth])

  useEffect(() => {
    localStorage.setItem('quillmark:notelist-width', String(noteListWidth))
  }, [noteListWidth])
  const [commandOpen, setCommandOpen] = useState(false)
  const [viewMode, setViewMode] = useState<EditorViewMode>(() => {
    const saved = localStorage.getItem('quillmark:view-mode')
    if (saved === 'editor' || saved === 'split' || saved === 'preview') {
      return saved
    }
    return 'split'
  })

  useEffect(() => {
    localStorage.setItem('quillmark:view-mode', viewMode)
  }, [viewMode])
  const [focusEditorTick, setFocusEditorTick] = useState(0)
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark')
  const [isDark, setIsDark] = useState(true)
  const [sortOrder, setSortOrder] = useState<NoteSortOrder>(() => {
    const saved = localStorage.getItem('quillmark:sort-order')
    if (saved === 'updated' || saved === 'created' || saved === 'title') {
      return saved
    }
    return 'updated'
  })
  const [searchInput, setSearchInput] = useState('')

  useEffect(() => {
    localStorage.setItem('quillmark:sort-order', sortOrder)
  }, [sortOrder])
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(() => {
    return localStorage.getItem('quillmark:selected-note-id')
  })

  useEffect(() => {
    if (selectedNoteId) {
      localStorage.setItem('quillmark:selected-note-id', selectedNoteId)
    } else {
      localStorage.removeItem('quillmark:selected-note-id')
    }
  }, [selectedNoteId])
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  const [draftTitle, setDraftTitle] = useState('')
  const [draftBody, setDraftBody] = useState('')
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle')

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingSaveRef = useRef<{
    noteId: string
    title: string
    body: string
  } | null>(null)
  const createNoteRef = useRef<() => Promise<void>>(async () => {})

  // Sync Electron nativeTheme (initial fetch + Main -> Renderer push subscription)
  useEffect(() => {
    void window.api.getTheme().then((state) => {
      setThemeMode(state.mode)
      setIsDark(state.shouldUseDarkColors)
      document.documentElement.dataset.theme = state.shouldUseDarkColors
        ? 'dark'
        : 'light'
    })
    const unsubscribe = window.api.onThemeUpdated((state) => {
      setThemeMode(state.mode)
      setIsDark(state.shouldUseDarkColors)
      document.documentElement.dataset.theme = state.shouldUseDarkColors
        ? 'dark'
        : 'light'
    })
    return unsubscribe
  }, [])

  // Global app keyboard shortcuts (Ctrl/Cmd + K, N, \, E, P, Shift+D)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey
      if (!mod || e.altKey) return

      const key = e.key.toLowerCase()

      if (key === 'k' && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        setCommandOpen((prev) => !prev)
        return
      }

      if (commandOpen) return

      if (key === 'n' && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        void createNoteRef.current()
      } else if ((e.key === '\\' || e.code === 'Backslash') && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        if (zenMode) {
          setZenMode(false)
          setSidebarOpen(true)
        } else {
          setSidebarOpen((open) => !open)
        }
      } else if (key === 'e' && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        setViewMode('editor')
        setFocusEditorTick((t) => t + 1)
      } else if (key === 's' && e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        setViewMode('split')
      } else if (key === 'p' && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        setViewMode('preview')
      } else if (key === 'd' && e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        setZenMode((z) => !z)
      }
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true })
    return () =>
      window.removeEventListener('keydown', handleKeyDown, { capture: true })
  }, [commandOpen, zenMode])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 180)
    return () => clearTimeout(t)
  }, [searchInput])

  const activeFilter = useMemo<NoteFilter>(() => {
    const filter: NoteFilter = {}
    if (activeNav.type === 'pinned') filter.pinnedOnly = true
    if (activeNav.type === 'trash') filter.trashedOnly = true
    if (activeNav.type === 'notebook') filter.notebookId = activeNav.id
    if (activeNav.type === 'status') filter.status = activeNav.status
    if (activeNav.type === 'tag') filter.tagId = activeNav.id
    if (debouncedSearch.trim()) filter.search = debouncedSearch.trim()
    return filter
  }, [activeNav, debouncedSearch])

  const selectNoteWithHistory = useCallback((id: string | null) => {
    setSelectedNoteId(id)
    if (!id) return
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1)
      if (sliced[sliced.length - 1] === id) return sliced
      const next = [...sliced, id]
      setHistoryIndex(next.length - 1)
      return next
    })
  }, [historyIndex])

  const refreshData = useCallback(
    async (preferNoteId?: string | null) => {
      try {
        const [nbList, tagList, filteredNotes, everyNote, counts] =
          await Promise.all([
            window.api.listNotebooks(),
            window.api.listTags(),
            window.api.listNotes(activeFilter),
            window.api.listNotes(),
            window.api.getCounts()
          ])

        setNotebooks(nbList)
        setTags(tagList)

        // If a restored notebook or tag no longer exists, safely fall back to All Notes
        if (
          activeNav.type === 'notebook' &&
          !nbList.some((nb) => nb.id === activeNav.id)
        ) {
          setActiveNav({ type: 'all' })
          return
        }
        if (
          activeNav.type === 'tag' &&
          !tagList.some((t) => t.id === activeNav.id)
        ) {
          setActiveNav({ type: 'all' })
          return
        }

        setNotes(filteredNotes)
        setAllNotes(everyNote)
        setTotalNotesCount(counts.total)
        setPinnedNotesCount(counts.pinned)
        setTrashedNotesCount(counts.trashed)
        setStatusCounts(counts.status)

        setSelectedNoteId((currentId) => {
          const target = preferNoteId !== undefined ? preferNoteId : currentId
          if (target && filteredNotes.some((n) => n.id === target)) {
            return target
          }
          return filteredNotes[0]?.id ?? null
        })
      } catch (err) {
        console.error('Failed to refresh workspace data:', err)
      }
    },
    [activeFilter, activeNav]
  )

  useEffect(() => {
    refreshData()
  }, [refreshData])

  const sortedNotes = useMemo(() => {
    const copy = [...notes]
    copy.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
      if (sortOrder === 'created') return b.createdAt - a.createdAt
      if (sortOrder === 'title') return a.title.localeCompare(b.title)
      return b.updatedAt - a.updatedAt
    })
    return copy
  }, [notes, sortOrder])

  const selectedNote = useMemo(
    () => sortedNotes.find((n) => n.id === selectedNoteId) ?? null,
    [sortedNotes, selectedNoteId]
  )

  const flushPendingSave = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    const pending = pendingSaveRef.current
    if (!pending) return
    pendingSaveRef.current = null

    try {
      const updated = await window.api.updateNote(pending.noteId, {
        title: pending.title,
        body: pending.body
      })
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
      setAllNotes((prev) =>
        prev.map((n) => (n.id === updated.id ? updated : n))
      )
      setSaveState('saved')
    } catch (err) {
      console.error('Failed to save note:', err)
      setSaveState('error')
    }
  }, [])

  useEffect(() => {
    void flushPendingSave()
    if (selectedNote) {
      setDraftTitle(selectedNote.title)
      setDraftBody(selectedNote.body)
      setSaveState('saved')
    } else {
      setDraftTitle('')
      setDraftBody('')
      setSaveState('idle')
    }
  }, [selectedNote?.id, flushPendingSave])

  const scheduleAutoSave = useCallback(
    (noteId: string, title: string, body: string) => {
      pendingSaveRef.current = { noteId, title, body }
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      setSaveState('saving')

      saveTimerRef.current = setTimeout(() => {
        void flushPendingSave()
      }, 400)
    },
    [flushPendingSave]
  )

  useEffect(() => {
    const handleBeforeUnload = () => {
      void flushPendingSave()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      void flushPendingSave()
    }
  }, [flushPendingSave])

  const sectionTitle = useMemo(() => {
    if (activeNav.type === 'all') return 'All Notes'
    if (activeNav.type === 'pinned') return 'Pinned'
    if (activeNav.type === 'trash') return 'Trash'
    if (activeNav.type === 'notebook') {
      return notebooks.find((nb) => nb.id === activeNav.id)?.name ?? 'Notebook'
    }
    if (activeNav.type === 'status') {
      return (
        STATUS_ITEMS.find((s) => s.value === activeNav.status)?.label ?? 'Status'
      )
    }
    const tag = tags.find((t) => t.id === activeNav.id)
    return tag ? `#${tag.name}` : 'Tag'
  }, [activeNav, notebooks, tags])

  function handleGoBack() {
    if (historyIndex <= 0) return
    const nextIdx = historyIndex - 1
    setHistoryIndex(nextIdx)
    setSelectedNoteId(history[nextIdx])
  }

  function handleGoForward() {
    if (historyIndex >= history.length - 1) return
    const nextIdx = historyIndex + 1
    setHistoryIndex(nextIdx)
    setSelectedNoteId(history[nextIdx])
  }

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
    const nb = notebooks.find((n) => n.id === id)
    const confirmed = await window.api.confirmDialog({
      title: 'Delete Notebook',
      message: `Delete "${nb?.name ?? 'this notebook'}"?`,
      detail: 'Notes inside this notebook will be kept in All Notes.',
      confirmLabel: 'Delete Notebook'
    })
    if (!confirmed) return
    await window.api.deleteNotebook(id)
    if (activeNav.type === 'notebook' && activeNav.id === id) {
      setActiveNav({ type: 'all' })
    }
    await refreshData()
  }

  async function handleCreateNote() {
    const notebookId =
      activeNav.type === 'notebook' ? activeNav.id : notebooks[0]?.id ?? null
    const status: NoteStatus =
      activeNav.type === 'status' ? activeNav.status : 'none'

    const created = await window.api.createNote({
      notebookId,
      title: 'Untitled Note',
      body: '',
      status
    })
    if (
      activeNav.type === 'pinned' ||
      activeNav.type === 'tag' ||
      activeNav.type === 'trash'
    ) {
      setActiveNav({ type: 'all' })
    }
    setViewMode('split')
    await refreshData(created.id)
  }
  createNoteRef.current = handleCreateNote

  async function handleTrashNote() {
    if (!selectedNote) return
    await window.api.trashNote(selectedNote.id)
    await refreshData(null)
  }

  async function handleRestoreNote() {
    if (!selectedNote) return
    await window.api.restoreNote(selectedNote.id)
    await refreshData(null)
  }

  async function handleDeleteNotePermanently() {
    if (!selectedNote) return
    const confirmed = await window.api.confirmDialog({
      title: 'Delete Forever',
      message: `Permanently delete "${selectedNote.title.trim() || 'Untitled Note'}"?`,
      detail: 'This action cannot be undone.',
      confirmLabel: 'Delete Forever'
    })
    if (!confirmed) return
    await window.api.deleteNote(selectedNote.id)
    await refreshData(null)
  }

  async function handleEmptyTrash() {
    const confirmed = await window.api.confirmDialog({
      title: 'Empty Trash',
      message: 'Permanently delete all notes in Trash?',
      detail: 'This action cannot be undone.',
      confirmLabel: 'Empty Trash'
    })
    if (!confirmed) return
    await window.api.emptyTrash()
    await refreshData(null)
  }

  async function handleNoteContextMenu(note: Note) {
    const action = await window.api.showNoteContextMenu(note.id)
    if (!action) return

    if (action === 'pin') {
      await window.api.updateNote(note.id, { isPinned: !note.isPinned })
      await refreshData(note.id)
    } else if (action === 'duplicate') {
      const copy = await window.api.duplicateNote(note.id)
      await refreshData(copy.id)
    } else if (action === 'export') {
      await window.api.exportMarkdown(note.id)
    } else if (action === 'trash') {
      await window.api.trashNote(note.id)
      await refreshData(selectedNoteId === note.id ? null : selectedNoteId)
    } else if (action === 'restore') {
      await window.api.restoreNote(note.id)
      await refreshData(selectedNoteId === note.id ? null : selectedNoteId)
    } else if (action === 'delete-permanent') {
      const confirmed = await window.api.confirmDialog({
        title: 'Delete Forever',
        message: `Permanently delete "${note.title.trim() || 'Untitled Note'}"?`,
        detail: 'This action cannot be undone.',
        confirmLabel: 'Delete Forever'
      })
      if (!confirmed) return
      await window.api.deleteNote(note.id)
      await refreshData(selectedNoteId === note.id ? null : selectedNoteId)
    }
  }

  async function handleTogglePin() {
    if (!selectedNote) return
    await window.api.updateNote(selectedNote.id, { isPinned: !selectedNote.isPinned })
    await refreshData(selectedNote.id)
  }

  async function handleChangeNotebook(notebookId: string | null) {
    if (!selectedNote) return
    await window.api.updateNote(selectedNote.id, { notebookId })
    await refreshData(selectedNote.id)
  }

  async function handleChangeStatus(status: NoteStatus) {
    if (!selectedNote) return
    await window.api.updateNote(selectedNote.id, { status })
    await refreshData(selectedNote.id)
  }

  async function handleAddTag(tagName: string) {
    if (!selectedNote) return
    await window.api.addTagToNote(selectedNote.id, tagName)
    await refreshData(selectedNote.id)
  }

  async function handleRemoveTag(tagId: string) {
    if (!selectedNote) return
    await window.api.removeTagFromNote(selectedNote.id, tagId)
    await refreshData(selectedNote.id)
  }

  async function handleImportMarkdown() {
    const targetNotebookId =
      activeNav.type === 'notebook' ? activeNav.id : notebooks[0]?.id ?? null
    const imported = await window.api.importMarkdown(targetNotebookId)
    if (imported.length > 0) {
      if (activeNav.type === 'pinned' || activeNav.type === 'tag') {
        setActiveNav({ type: 'all' })
      }
      await refreshData(imported[0].id)
    }
  }

  async function handleExportNote() {
    if (!selectedNote) return
    await window.api.exportMarkdown(selectedNote.id)
  }

  async function handleCycleTheme() {
    const next: ThemeMode =
      themeMode === 'dark' ? 'light' : themeMode === 'light' ? 'system' : 'dark'
    const state = await window.api.setTheme(next)
    setThemeMode(state.mode)
    setIsDark(state.shouldUseDarkColors)
    document.documentElement.dataset.theme = state.shouldUseDarkColors
      ? 'dark'
      : 'light'
  }

  const showSidebar = !zenMode && sidebarOpen
  const showNoteList = !zenMode
  const layoutTransitionKey = `${showSidebar}-${showNoteList}`
  const targetEditorPaneWidth =
    window.innerWidth -
    (showSidebar ? sidebarWidth + 1 : 0) -
    (showNoteList ? noteListWidth + 1 : 0)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--surface)] text-[var(--on-surface)]">
      {/* Animated Sidebar Pane (non-clipping drawer glide via margin-left) */}
      <div
        style={{
          width: sidebarWidth,
          marginLeft: showSidebar ? 0 : -sidebarWidth
        }}
        className={`h-full shrink-0 overflow-hidden will-change-[margin-left,opacity] ${
          isResizing
            ? 'transition-none'
            : 'transition-[margin-left,opacity] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
        } ${showSidebar ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <Sidebar
          width={sidebarWidth}
          notebooks={notebooks}
          tags={tags}
          totalNotesCount={totalNotesCount}
          pinnedNotesCount={pinnedNotesCount}
          trashedNotesCount={trashedNotesCount}
          statusCounts={statusCounts}
          activeNav={activeNav}
          themeMode={themeMode}
          onSelectNav={setActiveNav}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onImportMarkdown={handleImportMarkdown}
          onCycleTheme={handleCycleTheme}
          onCreateNotebook={handleCreateNotebook}
          onRenameNotebook={handleRenameNotebook}
          onDeleteNotebook={handleDeleteNotebook}
        />
      </div>

      <ResizeHandle
        onDraggingChange={setIsResizing}
        onResize={(delta) =>
          setSidebarWidth((w) => Math.min(360, Math.max(160, w + delta)))
        }
        onReset={() => setSidebarWidth(208)}
        className={
          isResizing
            ? showSidebar
              ? 'w-px opacity-100 transition-none'
              : 'pointer-events-none w-0 opacity-0 transition-none'
            : showSidebar
              ? 'w-px opacity-100 transition-[width,opacity] duration-[300ms] ease-out'
              : 'pointer-events-none w-0 opacity-0 transition-[width,opacity] duration-[300ms] ease-out'
        }
      />

      {/* Animated Note List Pane (non-clipping drawer glide via margin-left) */}
      <div
        style={{
          width: noteListWidth,
          marginLeft: showNoteList ? 0 : -noteListWidth
        }}
        className={`h-full shrink-0 overflow-hidden will-change-[margin-left,opacity] ${
          isResizing
            ? 'transition-none'
            : 'transition-[margin-left,opacity] duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
        } ${showNoteList ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <NoteList
          width={noteListWidth}
          notes={sortedNotes}
          selectedNoteId={selectedNoteId}
          sectionTitle={sectionTitle}
          searchInput={searchInput}
          sortOrder={sortOrder}
          sidebarOpen={sidebarOpen}
          isTrashView={activeNav.type === 'trash'}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onSearchChange={setSearchInput}
          onChangeSort={setSortOrder}
          onSelectNote={selectNoteWithHistory}
          onNoteContextMenu={handleNoteContextMenu}
          onCreateNote={handleCreateNote}
          onEmptyTrash={handleEmptyTrash}
        />
      </div>

      <ResizeHandle
        onDraggingChange={setIsResizing}
        onResize={(delta) =>
          setNoteListWidth((w) => Math.min(480, Math.max(220, w + delta)))
        }
        onReset={() => setNoteListWidth(288)}
        className={
          isResizing
            ? showNoteList
              ? 'w-px opacity-100 transition-none'
              : 'pointer-events-none w-0 opacity-0 transition-none'
            : showNoteList
              ? 'w-px opacity-100 transition-[width,opacity] duration-[300ms] ease-out'
              : 'pointer-events-none w-0 opacity-0 transition-[width,opacity] duration-[300ms] ease-out'
        }
      />

      <EditorPane
        note={selectedNote}
        notebooks={notebooks}
        allTags={tags}
        draftTitle={draftTitle}
        draftBody={draftBody}
        saveState={saveState}
        viewMode={viewMode}
        focusEditorTick={focusEditorTick}
        zenMode={zenMode}
        isDark={isDark}
        layoutTransitionKey={layoutTransitionKey}
        targetPaneWidth={targetEditorPaneWidth}
        canGoBack={historyIndex > 0}
        canGoForward={historyIndex >= 0 && historyIndex < history.length - 1}
        onGoBack={handleGoBack}
        onGoForward={handleGoForward}
        onChangeViewMode={setViewMode}
        onToggleZenMode={() => setZenMode((z) => !z)}
        onTitleChange={(next) => {
          setDraftTitle(next)
          if (selectedNote) scheduleAutoSave(selectedNote.id, next, draftBody)
        }}
        onBodyChange={(next) => {
          setDraftBody(next)
          if (selectedNote) scheduleAutoSave(selectedNote.id, draftTitle, next)
        }}
        onChangeNotebook={handleChangeNotebook}
        onChangeStatus={handleChangeStatus}
        onTogglePin={handleTogglePin}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        onExportNote={handleExportNote}
        onTrashNote={handleTrashNote}
        onRestoreNote={handleRestoreNote}
        onDeleteNotePermanently={handleDeleteNotePermanently}
        onCreateNote={handleCreateNote}
      />

      <CommandPalette
        open={commandOpen}
        notes={allNotes}
        onClose={() => setCommandOpen(false)}
        onSelectNote={(id) => {
          setActiveNav({ type: 'all' })
          setSearchInput('')
          selectNoteWithHistory(id)
        }}
        onCreateNote={handleCreateNote}
        onChangeViewMode={setViewMode}
        onToggleZenMode={() => setZenMode((z) => !z)}
      />
    </div>
  )
}
