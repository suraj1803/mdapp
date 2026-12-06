import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as lezerTags } from '@lezer/highlight'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Circle,
  Columns2,
  Download,
  Eye,
  Folder,
  Maximize2,
  Minimize2,
  PauseCircle,
  Pencil,
  PlayCircle,
  RotateCcw,
  Trash2,
  X,
  XCircle
} from 'lucide-react'
import type { Note, Notebook, NoteStatus, Tag } from '../../../shared/types'
import { cn } from '../lib/utils'
import { getTagColor } from '../utils/colors'
import { MarkdownPreview } from './MarkdownPreview'
import { Button } from './ui/button'
import { PopoverSelect, type PopoverSelectOption } from './ui/popover-select'
import { ResizeHandle } from './ui/resize-handle'
import { Tooltip } from './ui/tooltip'
import { markdownFormattingExtensions } from '../editor/markdownKeymap'

export type EditorViewMode = 'editor' | 'split' | 'preview'

const darkEditorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#0B0B0D',
      color: '#D0D0D7',
      fontSize: '16px'
    },
    '.cm-scroller': {
      fontFamily:
        "'SF Mono', 'SFMono-Regular', 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, monospace",
      fontWeight: '400',
      lineHeight: '28px',
      paddingTop: '18px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#60A5FA',
      paddingLeft: '8px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#0B0B0D',
      color: 'rgba(110, 110, 120, 0.7)',
      fontSize: '13px',
      borderRight: 'none',
      minWidth: '44px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#ECECEF'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(26, 26, 32, 0.5)',
      boxShadow: 'inset 2px 0 0 rgba(96, 165, 250, 0.8)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(96, 165, 250, 0.25) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#60A5FA'
    }
  },
  { dark: true }
)

const lightEditorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#FFFFFF',
      color: '#32323A',
      fontSize: '16px'
    },
    '.cm-scroller': {
      fontFamily:
        "'SF Mono', 'SFMono-Regular', 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, monospace",
      fontWeight: '400',
      lineHeight: '28px',
      paddingTop: '18px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#2563EB',
      paddingLeft: '8px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#FFFFFF',
      color: '#9CA3AF',
      fontSize: '13px',
      borderRight: 'none',
      minWidth: '44px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#18181B'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(37, 99, 235, 0.05)',
      boxShadow: 'inset 2px 0 0 rgba(37, 99, 235, 0.7)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(37, 99, 235, 0.18) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#2563EB'
    }
  },
  { dark: false }
)

const darkHighlightStyle = HighlightStyle.define([
  { tag: lezerTags.heading1, color: '#F472B6', fontWeight: '500', fontSize: '1.15em' },
  { tag: lezerTags.heading2, color: '#F472B6', fontWeight: '500', fontSize: '1.08em' },
  { tag: lezerTags.heading3, color: '#F472B6', fontWeight: '500' },
  { tag: lezerTags.heading, color: '#F472B6', fontWeight: '500' },
  { tag: lezerTags.strong, color: '#60A5FA', fontWeight: '600' },
  { tag: lezerTags.emphasis, color: '#ECECEF', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#60A5FA', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#60A5FA' },
  { tag: lezerTags.monospace, color: '#34D399' },
  { tag: lezerTags.quote, color: '#94949E', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#60A5FA' },
  { tag: lezerTags.meta, color: '#6E6E78' },
  { tag: lezerTags.keyword, color: '#A78BFA' },
  { tag: lezerTags.string, color: '#34D399' },
  { tag: lezerTags.comment, color: '#6E6E78', fontStyle: 'italic' }
])

const lightHighlightStyle = HighlightStyle.define([
  { tag: lezerTags.heading1, color: '#DB2777', fontWeight: '600', fontSize: '1.15em' },
  { tag: lezerTags.heading2, color: '#DB2777', fontWeight: '600', fontSize: '1.08em' },
  { tag: lezerTags.heading3, color: '#DB2777', fontWeight: '600' },
  { tag: lezerTags.heading, color: '#DB2777', fontWeight: '600' },
  { tag: lezerTags.strong, color: '#2563EB', fontWeight: '600' },
  { tag: lezerTags.emphasis, color: '#18181B', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#2563EB', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#2563EB' },
  { tag: lezerTags.monospace, color: '#059669' },
  { tag: lezerTags.quote, color: '#646470', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#2563EB' },
  { tag: lezerTags.meta, color: '#8B8B97' },
  { tag: lezerTags.keyword, color: '#7C3AED' },
  { tag: lezerTags.string, color: '#059669' },
  { tag: lezerTags.comment, color: '#8B8B97', fontStyle: 'italic' }
])

const darkExtensions = [
  markdown(),
  syntaxHighlighting(darkHighlightStyle),
  EditorView.lineWrapping,
  ...markdownFormattingExtensions
]

const lightExtensions = [
  markdown(),
  syntaxHighlighting(lightHighlightStyle),
  EditorView.lineWrapping,
  ...markdownFormattingExtensions
]

export function StatusIcon({
  status,
  className = 'h-3.5 w-3.5'
}: {
  status: NoteStatus
  className?: string
}) {
  switch (status) {
    case 'active':
      return <PlayCircle className={cn(className, 'text-[var(--accent-blue)]')} />
    case 'on_hold':
      return <PauseCircle className={cn(className, 'text-[var(--accent-amber)]')} />
    case 'completed':
      return <CheckCircle2 className={cn(className, 'text-[var(--accent-green)]')} />
    case 'dropped':
      return <XCircle className={cn(className, 'text-[var(--accent-red)]')} />
    default:
      return <Circle className={cn(className, 'text-[var(--on-surface-subtle)]')} />
  }
}

interface EditorPaneProps {
  note: Note | null
  notebooks: Notebook[]
  allTags: Tag[]
  draftTitle: string
  draftBody: string
  saveState: 'idle' | 'saving' | 'saved'
  viewMode: EditorViewMode
  zenMode: boolean
  isDark: boolean
  canGoBack: boolean
  canGoForward: boolean
  onGoBack: () => void
  onGoForward: () => void
  onChangeViewMode: (mode: EditorViewMode) => void
  onToggleZenMode: () => void
  onTitleChange: (title: string) => void
  onBodyChange: (body: string) => void
  onChangeNotebook: (notebookId: string | null) => void
  onChangeStatus: (status: NoteStatus) => void
  onTogglePin: () => void
  onAddTag: (tagName: string) => Promise<void>
  onRemoveTag: (tagId: string) => Promise<void>
  onExportNote: () => Promise<void>
  onTrashNote: () => void
  onRestoreNote: () => void
  onDeleteNotePermanently: () => void
  onCreateNote: () => void
}

export function EditorPane({
  note,
  notebooks,
  allTags,
  draftTitle,
  draftBody,
  saveState,
  viewMode,
  zenMode,
  isDark,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  onChangeViewMode,
  onToggleZenMode,
  onTitleChange,
  onBodyChange,
  onChangeNotebook,
  onChangeStatus,
  onTogglePin,
  onAddTag,
  onRemoveTag,
  onExportNote,
  onTrashNote,
  onRestoreNote,
  onDeleteNotePermanently,
  onCreateNote
}: EditorPaneProps) {
  const [tagMenuOpen, setTagMenuOpen] = useState(false)
  const [newTag, setNewTag] = useState('')
  const tagPopoverRef = useRef<HTMLDivElement>(null)
  const splitContainerRef = useRef<HTMLDivElement>(null)
  const editorWrapRef = useRef<HTMLDivElement>(null)
  const previewScrollRef = useRef<HTMLDivElement>(null)
  const [isSplitting, setIsSplitting] = useState(false)
  const [splitRatio, setSplitRatio] = useState<number>(() => {
    const saved = Number(localStorage.getItem('quillmark:split-ratio'))
    return saved >= 25 && saved <= 75 ? saved : 50
  })

  useEffect(() => {
    localStorage.setItem('quillmark:split-ratio', String(splitRatio))
  }, [splitRatio])

  // Bidirectional sync-scroll between CodeMirror and Preview in Split mode
  useEffect(() => {
    if (viewMode !== 'split' || !note) return

    let cleanup: (() => void) | undefined
    const rafId = requestAnimationFrame(() => {
      const editorScroller = editorWrapRef.current?.querySelector(
        '.cm-scroller'
      ) as HTMLElement | null
      const previewScroller = previewScrollRef.current
      if (!editorScroller || !previewScroller) return

      let activeSource: 'editor' | 'preview' | null = null
      let releaseTimer: ReturnType<typeof setTimeout> | null = null

      const scheduleRelease = () => {
        if (releaseTimer) clearTimeout(releaseTimer)
        releaseTimer = setTimeout(() => {
          activeSource = null
        }, 50)
      }

      const syncScroll = (
        from: HTMLElement,
        to: HTMLElement,
        source: 'editor' | 'preview'
      ) => {
        if (activeSource && activeSource !== source) return
        const maxFrom = from.scrollHeight - from.clientHeight
        const maxTo = to.scrollHeight - to.clientHeight
        if (maxFrom <= 0 || maxTo <= 0) return

        activeSource = source
        const ratio = from.scrollTop / maxFrom
        to.scrollTop = ratio * maxTo
        scheduleRelease()
      }

      const onEditorScroll = () =>
        syncScroll(editorScroller, previewScroller, 'editor')
      const onPreviewScroll = () =>
        syncScroll(previewScroller, editorScroller, 'preview')

      editorScroller.addEventListener('scroll', onEditorScroll, { passive: true })
      previewScroller.addEventListener('scroll', onPreviewScroll, {
        passive: true
      })

      cleanup = () => {
        if (releaseTimer) clearTimeout(releaseTimer)
        editorScroller.removeEventListener('scroll', onEditorScroll)
        previewScroller.removeEventListener('scroll', onPreviewScroll)
      }
    })

    return () => {
      cancelAnimationFrame(rafId)
      cleanup?.()
    }
  }, [viewMode, note?.id])

  useEffect(() => {
    if (!note) return
    const map: Record<string, NoteStatus> = {
      '1': 'none',
      '2': 'active',
      '3': 'on_hold',
      '4': 'completed',
      '5': 'dropped'
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && map[e.key]) {
        e.preventDefault()
        onChangeStatus(map[e.key])
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [note, onChangeStatus])

  useEffect(() => {
    if (!tagMenuOpen) return
    function handleMouseDown(e: MouseEvent) {
      if (
        tagPopoverRef.current &&
        !tagPopoverRef.current.contains(e.target as Node)
      ) {
        setTagMenuOpen(false)
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setTagMenuOpen(false)
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [tagMenuOpen])

  useEffect(() => {
    setTagMenuOpen(false)
    setNewTag('')
  }, [note?.id])

  const notebookOptions = useMemo<PopoverSelectOption<string>[]>(
    () => [
      {
        value: '',
        label: 'No Notebook',
        icon: <Folder className="h-3.5 w-3.5 text-[var(--on-surface-subtle)]" />
      },
      ...notebooks.map((nb) => ({
        value: nb.id,
        label: nb.name,
        icon: <Folder className="h-3.5 w-3.5 text-[var(--on-surface-muted)]" />
      }))
    ],
    [notebooks]
  )

  const statusOptions = useMemo<PopoverSelectOption<NoteStatus>[]>(
    () => [
      { value: 'none', label: 'No Status', shortcut: 'Alt+1' },
      {
        value: 'active',
        label: 'In Progress',
        icon: <StatusIcon status="active" />,
        shortcut: 'Alt+2'
      },
      {
        value: 'on_hold',
        label: 'Paused',
        icon: <StatusIcon status="on_hold" />,
        shortcut: 'Alt+3'
      },
      {
        value: 'completed',
        label: 'Done',
        icon: <StatusIcon status="completed" />,
        shortcut: 'Alt+4'
      },
      {
        value: 'dropped',
        label: 'Archived',
        icon: <StatusIcon status="dropped" />,
        shortcut: 'Alt+5'
      }
    ],
    []
  )

  const tagSuggestions = useMemo(() => {
    if (!note) return []
    const attached = new Set(note.tags.map((t) => t.name.toLowerCase()))
    const q = newTag.trim().toLowerCase().replace(/^#+/, '')
    return allTags
      .filter((t) => !attached.has(t.name.toLowerCase()))
      .filter((t) => !q || t.name.toLowerCase().includes(q))
      .slice(0, 6)
  }, [allTags, note, newTag])

  async function handleAddTagValue(name: string) {
    const cleaned = name.trim().replace(/^#+/, '')
    if (!cleaned) return
    await onAddTag(cleaned)
    setNewTag('')
    setTagMenuOpen(false)
  }

  async function handleTagSubmit(e: FormEvent) {
    e.preventDefault()
    await handleAddTagValue(newTag)
  }

  return (
    <main className="@container flex min-w-0 flex-1 flex-col bg-[var(--surface)]">
      {/* Top Toolbar (container-responsive so icons never overlap on narrow panes) */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-1.5 px-2.5 @[460px]:px-3.5">
        <div className="flex shrink-0 items-center gap-0.5 @[460px]:gap-1">
          <Tooltip label={zenMode ? 'Exit Focus Mode' : 'Expand Editor'}>
            <button
              type="button"
              onClick={onToggleZenMode}
              aria-label="Expand editor"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] @[460px]:h-9 @[460px]:w-9"
            >
              {zenMode ? (
                <Minimize2 className="h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]" />
              ) : (
                <Maximize2 className="h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]" />
              )}
            </button>
          </Tooltip>

          <div className="hidden items-center gap-1 @[460px]:flex">
            <Tooltip label="Previous Note">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={onGoBack}
                aria-label="Back"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowLeft className="h-[18px] w-[18px]" />
              </button>
            </Tooltip>

            <Tooltip label="Next Note">
              <button
                type="button"
                disabled={!canGoForward}
                onClick={onGoForward}
                aria-label="Forward"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowRight className="h-[18px] w-[18px]" />
              </button>
            </Tooltip>
          </div>

          {note && saveState === 'saving' && (
            <span className="ml-1 hidden text-[11px] text-[var(--on-surface-subtle)] @[540px]:inline">
              Saving…
            </span>
          )}
        </div>

        {/* 3-Way View Mode Toggle */}
        <div
          role="tablist"
          aria-label="Editor view mode"
          className="inline-flex shrink-0 items-center divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--surface-input)]"
        >
          {(
            [
              { id: 'editor', title: 'Show Editor', icon: Pencil },
              { id: 'split', title: 'Split View', icon: Columns2 },
              { id: 'preview', title: 'Show Preview', icon: Eye }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = viewMode === tab.id
            return (
              <Tooltip key={tab.id} label={tab.title}>
                <button
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onChangeViewMode(tab.id)}
                  className={cn(
                    'relative inline-flex h-8 w-9 cursor-pointer items-center justify-center rounded-none transition-colors @[460px]:w-12',
                    active
                      ? 'bg-[var(--surface-tab-active)] text-[var(--on-surface)]'
                      : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]'
                  )}
                >
                  <Icon className="h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]" />
                  {active && (
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent-blue)]" />
                  )}
                </button>
              </Tooltip>
            )
          })}
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-0.5 @[460px]:gap-1">
          {note && (
            <>
              <Tooltip label="Export Markdown">
                <button
                  type="button"
                  onClick={() => void onExportNote()}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] @[460px]:h-9 @[460px]:w-9"
                >
                  <Download className="h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]" />
                </button>
              </Tooltip>
              <Tooltip label={note.isPinned ? 'Unpin Note' : 'Pin Note'}>
                <button
                  type="button"
                  onClick={onTogglePin}
                  className={cn(
                    'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors @[460px]:h-9 @[460px]:w-9',
                    note.isPinned
                      ? 'bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]'
                      : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]'
                  )}
                >
                  <Bookmark
                    className={cn(
                      'h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]',
                      note.isPinned && 'fill-current'
                    )}
                  />
                </button>
              </Tooltip>
              {note.deletedAt ? (
                <>
                  <Tooltip label="Restore Note">
                    <button
                      type="button"
                      onClick={onRestoreNote}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--accent-green)] transition-colors hover:bg-[var(--accent-green)]/15 @[460px]:h-9 @[460px]:w-9"
                    >
                      <RotateCcw className="h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]" />
                    </button>
                  </Tooltip>
                  <Tooltip label="Delete Forever">
                    <button
                      type="button"
                      onClick={onDeleteNotePermanently}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--accent-red)] transition-colors hover:bg-[var(--accent-red)]/15 @[460px]:h-9 @[460px]:w-9"
                    >
                      <Trash2 className="h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]" />
                    </button>
                  </Tooltip>
                </>
              ) : (
                <Tooltip label="Move to Trash">
                  <button
                    type="button"
                    onClick={onTrashNote}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--accent-red)]/15 hover:text-[var(--accent-red)] @[460px]:h-9 @[460px]:w-9"
                  >
                    <Trash2 className="h-[17px] w-[17px] @[460px]:h-[18px] @[460px]:w-[18px]" />
                  </button>
                </Tooltip>
              )}
            </>
          )}
        </div>
      </header>

      {note ? (
        <>
          {note.deletedAt && (
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--accent-red)]/10 px-5 py-2 text-xs">
              <span className="font-medium text-[var(--on-surface)]">
                This note is in Trash.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRestoreNote}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-pill)] bg-[var(--surface-popover)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restore
                </button>
                <button
                  type="button"
                  onClick={onDeleteNotePermanently}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--accent-red)]/20 px-2.5 py-1 text-[11.5px] font-medium text-[var(--accent-red)] transition-colors hover:bg-[var(--accent-red)]/30"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete Forever
                </button>
              </div>
            </div>
          )}

          {/* Compact Note Header */}
          <div className="flex flex-col gap-1.5 border-b border-[var(--border-hairline)] px-5 pt-1.5 pb-2.5">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full border-0 bg-transparent p-0 text-[20px] leading-[26px] font-semibold tracking-[-0.025em] text-[var(--on-surface)] placeholder:text-[var(--on-surface-subtle)] focus:outline-none"
            />

            <div className="flex flex-col gap-1.5 text-[11px] lg:@[520px]:flex-row lg:@[520px]:flex-wrap lg:@[520px]:items-center lg:@[520px]:gap-2">
              <div className="flex items-center gap-2">
                <PopoverSelect
                  value={note.notebookId ?? ''}
                  options={notebookOptions}
                  onChange={(val) => onChangeNotebook(val || null)}
                />

                <span className="text-[var(--border-hairline)]" aria-hidden="true">
                  ·
                </span>

                <PopoverSelect
                  value={note.status}
                  options={statusOptions}
                  placeholder="No Status"
                  onChange={(val) => onChangeStatus(val)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {note.tags.map((tag) => {
                  const color = getTagColor(tag.name)
                  return (
                    <span
                      key={tag.id}
                      className={cn(
                        'group/tag inline-flex items-center justify-center gap-1 rounded-full border px-2 pt-[4px] pb-[3px] text-[10.5px] leading-none font-medium transition-colors hover:text-[var(--on-surface)]',
                        color.pill
                      )}
                    >
                      <span>{tag.name}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveTag(tag.id)}
                        title={`Remove ${tag.name}`}
                        className="-mr-1 hidden cursor-pointer text-[var(--on-surface-muted)] hover:text-[var(--on-surface)] group-hover/tag:inline-flex"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  )
                })}

                {/* Zero-Shift Inline "Add Tags" Input */}
                <div ref={tagPopoverRef} className="relative inline-flex items-center">
                  <form onSubmit={handleTagSubmit} className="inline-flex items-center">
                    <input
                      type="text"
                      value={newTag}
                      onFocus={() => setTagMenuOpen(true)}
                      onChange={(e) => {
                        setNewTag(e.target.value)
                        setTagMenuOpen(true)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setNewTag('')
                          setTagMenuOpen(false)
                          e.currentTarget.blur()
                        }
                      }}
                      placeholder="Add Tags"
                      className="h-5 w-20 rounded bg-transparent px-1 text-[11px] text-[var(--on-surface)] placeholder:text-[var(--on-surface-subtle)] transition-colors hover:text-[var(--on-surface-muted)] focus:w-28 focus:bg-[var(--surface-input)] focus:outline-none"
                    />
                  </form>

                  {tagMenuOpen && tagSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 z-50 mt-1 w-44 overflow-hidden rounded-lg border border-[var(--border-pill)] bg-[var(--surface-popover)] p-1 shadow-2xl backdrop-blur-md">
                      {tagSuggestions.map((tag) => {
                        const color = getTagColor(tag.name)
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault()
                              handleAddTagValue(tag.name)
                            }}
                            className="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left text-xs text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]"
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={cn('h-2 w-2 rounded-full', color.dot)}
                              />
                              <span className="truncate">{tag.name}</span>
                            </span>
                            <span className="font-mono text-[10px] text-[var(--on-surface-subtle)]">
                              {tag.noteCount}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Split Editor & Preview with smooth transitions */}
          <div
            ref={splitContainerRef}
            className="flex min-h-0 flex-1 overflow-hidden"
          >
            {(viewMode === 'editor' || viewMode === 'split') && (
              <div
                ref={editorWrapRef}
                style={
                  viewMode === 'split'
                    ? { width: `${splitRatio}%`, flex: 'none' }
                    : undefined
                }
                className={cn(
                  'min-h-0 min-w-0 overflow-hidden bg-[var(--surface)]',
                  viewMode !== 'split' && 'flex-1',
                  isSplitting
                    ? 'transition-none'
                    : 'transition-[width] duration-[350ms] ease-[cubic-bezier(0.16,1,0.3,1)]'
                )}
              >
                <CodeMirror
                  value={draftBody}
                  height="100%"
                  className="h-full"
                  theme={isDark ? darkEditorTheme : lightEditorTheme}
                  extensions={isDark ? darkExtensions : lightExtensions}
                  basicSetup={{
                    lineNumbers: true,
                    highlightActiveLineGutter: true,
                    highlightActiveLine: true,
                    foldGutter: false,
                    autocompletion: false
                  }}
                  onChange={(value) => onBodyChange(value)}
                />
              </div>
            )}

            {viewMode === 'split' && (
              <ResizeHandle
                onDraggingChange={setIsSplitting}
                onResize={(deltaX) => {
                  const totalWidth = splitContainerRef.current?.clientWidth
                  if (!totalWidth) return
                  const deltaPct = (deltaX / totalWidth) * 100
                  setSplitRatio((prev) =>
                    Math.min(75, Math.max(25, prev + deltaPct))
                  )
                }}
                onReset={() => setSplitRatio(50)}
              />
            )}

            {(viewMode === 'preview' || viewMode === 'split') && (
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[var(--surface)]">
                <MarkdownPreview
                  content={draftBody}
                  onContentChange={onBodyChange}
                  scrollRef={previewScrollRef}
                />
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-[var(--on-surface-muted)]">
            No note selected
          </p>
          <Button onClick={onCreateNote} className="mt-4">
            New Note
          </Button>
        </div>
      )}
    </main>
  )
}
