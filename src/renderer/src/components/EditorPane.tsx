import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent
} from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { languages } from '@codemirror/language-data'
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
  FileText,
  Folder,
  Maximize2,
  Minimize2,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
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
import { createVimExtension, type VimModeLabel } from '../editor/vimExtension'

export type EditorViewMode = 'editor' | 'split' | 'preview'

const darkEditorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#0b0b0d',
      color: '#d2d2d9',
      fontSize: '16px'
    },
    '.cm-scroller': {
      fontFamily:
        "'SF Mono', 'SFMono-Regular', 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, monospace",
      fontWeight: '400',
      lineHeight: '28px',
      paddingTop: '16px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#60A5FA',
      paddingLeft: '8px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#0b0b0d',
      color: 'rgba(105, 105, 116, 0.72)',
      fontSize: '12.5px',
      borderRight: 'none',
      minWidth: '40px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#ededf0'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(28, 29, 36, 0.55)',
      boxShadow: 'inset 2px 0 0 rgba(96, 165, 250, 0.85)'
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
      backgroundColor: '#ffffff',
      color: '#32333b',
      fontSize: '16px'
    },
    '.cm-scroller': {
      fontFamily:
        "'SF Mono', 'SFMono-Regular', 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, Menlo, monospace",
      fontWeight: '400',
      lineHeight: '28px',
      paddingTop: '16px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#2563EB',
      paddingLeft: '8px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#ffffff',
      color: '#9ca3af',
      fontSize: '12.5px',
      borderRight: 'none',
      minWidth: '40px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#16161a'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(37, 99, 235, 0.045)',
      boxShadow: 'inset 2px 0 0 rgba(37, 99, 235, 0.75)'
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
  // Markdown prose
  { tag: lezerTags.heading1, color: '#F472B6', fontWeight: '500', fontSize: '1.15em' },
  { tag: lezerTags.heading2, color: '#F472B6', fontWeight: '500', fontSize: '1.08em' },
  { tag: lezerTags.heading3, color: '#F472B6', fontWeight: '500' },
  { tag: lezerTags.heading, color: '#F472B6', fontWeight: '500' },
  { tag: lezerTags.strong, color: '#60A5FA', fontWeight: '600' },
  { tag: lezerTags.emphasis, color: '#EDEDF0', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#60A5FA', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#60A5FA' },
  { tag: lezerTags.monospace, color: '#34D399' },
  { tag: lezerTags.quote, color: '#94949F', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#60A5FA' },
  { tag: lezerTags.meta, color: '#696974' },

  // Code block syntax (Tokyo Night palette matching Preview)
  { tag: [lezerTags.keyword, lezerTags.modifier], color: '#BB9AF7' },
  { tag: [lezerTags.operator, lezerTags.operatorKeyword], color: '#89DDFF' },
  { tag: [lezerTags.string, lezerTags.special(lezerTags.string)], color: '#9ECE6A' },
  { tag: [lezerTags.regexp, lezerTags.escape], color: '#B4F9F8' },
  { tag: [lezerTags.number, lezerTags.bool, lezerTags.null, lezerTags.atom], color: '#FF9E64' },
  {
    tag: [
      lezerTags.function(lezerTags.variableName),
      lezerTags.function(lezerTags.propertyName)
    ],
    color: '#7AA2F7'
  },
  { tag: [lezerTags.typeName, lezerTags.className, lezerTags.namespace], color: '#2AC3DE' },
  { tag: [lezerTags.propertyName, lezerTags.attributeName], color: '#73DACA' },
  { tag: lezerTags.variableName, color: '#C0CAF5' },
  { tag: lezerTags.definition(lezerTags.variableName), color: '#E0AF68' },
  { tag: [lezerTags.tagName, lezerTags.labelName], color: '#F7768E' },
  { tag: [lezerTags.bracket, lezerTags.angleBracket, lezerTags.punctuation], color: '#9AA5CE' },
  { tag: [lezerTags.comment, lezerTags.lineComment, lezerTags.blockComment], color: '#696974', fontStyle: 'italic' }
])

const lightHighlightStyle = HighlightStyle.define([
  // Markdown prose
  { tag: lezerTags.heading1, color: '#DB2777', fontWeight: '600', fontSize: '1.15em' },
  { tag: lezerTags.heading2, color: '#DB2777', fontWeight: '600', fontSize: '1.08em' },
  { tag: lezerTags.heading3, color: '#DB2777', fontWeight: '600' },
  { tag: lezerTags.heading, color: '#DB2777', fontWeight: '600' },
  { tag: lezerTags.strong, color: '#2563EB', fontWeight: '600' },
  { tag: lezerTags.emphasis, color: '#16161A', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#2563EB', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#2563EB' },
  { tag: lezerTags.monospace, color: '#059669' },
  { tag: lezerTags.quote, color: '#62636F', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#2563EB' },
  { tag: lezerTags.meta, color: '#8C8D99' },

  // Code block syntax (clean Light palette)
  { tag: [lezerTags.keyword, lezerTags.modifier], color: '#7C3AED' },
  { tag: [lezerTags.operator, lezerTags.operatorKeyword], color: '#0284C7' },
  { tag: [lezerTags.string, lezerTags.special(lezerTags.string)], color: '#15803D' },
  { tag: [lezerTags.regexp, lezerTags.escape], color: '#0F766E' },
  { tag: [lezerTags.number, lezerTags.bool, lezerTags.null, lezerTags.atom], color: '#C2410C' },
  {
    tag: [
      lezerTags.function(lezerTags.variableName),
      lezerTags.function(lezerTags.propertyName)
    ],
    color: '#2563EB'
  },
  { tag: [lezerTags.typeName, lezerTags.className, lezerTags.namespace], color: '#0E7490' },
  { tag: [lezerTags.propertyName, lezerTags.attributeName], color: '#047857' },
  { tag: lezerTags.variableName, color: '#1E293B' },
  { tag: lezerTags.definition(lezerTags.variableName), color: '#B45309' },
  { tag: [lezerTags.tagName, lezerTags.labelName], color: '#BE123C' },
  { tag: [lezerTags.bracket, lezerTags.angleBracket, lezerTags.punctuation], color: '#64748B' },
  { tag: [lezerTags.comment, lezerTags.lineComment, lezerTags.blockComment], color: '#8C8D99', fontStyle: 'italic' }
])

const markdownSupport = markdown({
  base: markdownLanguage,
  codeLanguages: languages
})

const darkExtensions = [
  markdownSupport,
  syntaxHighlighting(darkHighlightStyle),
  EditorView.lineWrapping,
  ...markdownFormattingExtensions
]

const lightExtensions = [
  markdownSupport,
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
  layoutTransitionKey: string
  targetPaneWidth: number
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
  layoutTransitionKey,
  targetPaneWidth,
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
  const [splitRatio, setSplitRatio] = useState<number>(() => {
    const saved = Number(localStorage.getItem('quillmark:split-ratio'))
    return saved >= 25 && saved <= 75 ? saved : 50
  })
  const [vimEnabled, setVimEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('quillmark:vim-mode')
    return saved === null ? true : saved === 'true'
  })
  const [vimMode, setVimMode] = useState<VimModeLabel>('NORMAL')
  const [lockedWidths, setLockedWidths] = useState<{
    editor: number | null
    preview: number | null
  }>({ editor: null, preview: null })
  const prevLayoutKeyRef = useRef(layoutTransitionKey)

  useEffect(() => {
    localStorage.setItem('quillmark:split-ratio', String(splitRatio))
  }, [splitRatio])

  useEffect(() => {
    localStorage.setItem('quillmark:vim-mode', String(vimEnabled))
    if (vimEnabled) setVimMode('NORMAL')
  }, [vimEnabled])

  const editorExtensions = useMemo(() => {
    const base = isDark ? darkExtensions : lightExtensions
    return vimEnabled ? [createVimExtension(setVimMode), ...base] : base
  }, [isDark, vimEnabled])

  // Lock Editor and Preview inner widths to their final target widths BEFORE frame 1
  // whenever Sidebar or Zen Mode toggles. Lines wrap ONCE instantaneously instead of
  // re-wrapping on every frame while the side panes smoothly glide open/closed.
  useLayoutEffect(() => {
    if (prevLayoutKeyRef.current === layoutTransitionKey) return
    prevLayoutKeyRef.current = layoutTransitionKey

    if (viewMode === 'editor') {
      setLockedWidths({ editor: Math.max(200, targetPaneWidth), preview: null })
    } else if (viewMode === 'preview') {
      setLockedWidths({ editor: null, preview: Math.max(200, targetPaneWidth) })
    } else {
      const editorWidth = Math.max(
        200,
        Math.round((targetPaneWidth - 1) * (splitRatio / 100))
      )
      const previewWidth = Math.max(200, targetPaneWidth - 1 - editorWidth)
      setLockedWidths({ editor: editorWidth, preview: previewWidth })
    }

    const timer = setTimeout(
      () => setLockedWidths({ editor: null, preview: null }),
      440
    )
    return () => clearTimeout(timer)
  }, [layoutTransitionKey, targetPaneWidth, viewMode, splitRatio])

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
        e.stopPropagation()
        onChangeStatus(map[e.key])
      }
    }
    window.addEventListener('keydown', handleKeyDown, { capture: true })
    return () =>
      window.removeEventListener('keydown', handleKeyDown, { capture: true })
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

  const stats = useMemo(() => {
    const trimmed = draftBody.trim()
    const words = trimmed ? trimmed.split(/\s+/).length : 0
    const chars = draftBody.length
    const lines = draftBody ? draftBody.split('\n').length : 1
    return { words, chars, lines }
  }, [draftBody])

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
      {/* Top Toolbar (aligned h-11 header across all 3 columns, container-responsive) */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-1.5 border-b border-[var(--border-hairline)] px-2.5 @[460px]:px-3.5 select-none">
        <div className="flex shrink-0 items-center gap-0.5 @[460px]:gap-1">
          <Tooltip
            label={zenMode ? 'Exit Focus Mode' : 'Expand Editor'}
            shortcut="Ctrl+Shift+D"
          >
            <button
              type="button"
              onClick={onToggleZenMode}
              aria-label="Expand editor"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] @[460px]:h-8 @[460px]:w-8"
            >
              {zenMode ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </Tooltip>

          <div className="hidden items-center gap-0.5 @[460px]:flex">
            <Tooltip label="Previous Note">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={onGoBack}
                aria-label="Back"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            </Tooltip>

            <Tooltip label="Next Note">
              <button
                type="button"
                disabled={!canGoForward}
                onClick={onGoForward}
                aria-label="Forward"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
        </div>

        {/* 3-Way View Mode Toggle */}
        <div
          role="tablist"
          aria-label="Editor view mode"
          className="inline-flex shrink-0 items-center divide-x divide-[var(--border-hairline)] overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--surface-input)]"
        >
          {(
            [
              {
                id: 'editor',
                title: 'Show Editor',
                shortcut: 'Ctrl+E',
                icon: Pencil
              },
              {
                id: 'split',
                title: 'Split View',
                shortcut: 'Ctrl+Shift+S',
                icon: Columns2
              },
              {
                id: 'preview',
                title: 'Show Preview',
                shortcut: 'Ctrl+P',
                icon: Eye
              }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = viewMode === tab.id
            return (
              <Tooltip key={tab.id} label={tab.title} shortcut={tab.shortcut}>
                <button
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onChangeViewMode(tab.id)}
                  className={cn(
                    'relative inline-flex h-7 w-9 cursor-pointer items-center justify-center rounded-none transition-colors @[460px]:w-11',
                    active
                      ? 'bg-[var(--surface-tab-active)] text-[var(--on-surface)]'
                      : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]'
                  )}
                >
                  <Icon className="h-4 w-4" />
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
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] @[460px]:h-8 @[460px]:w-8"
                >
                  <Download className="h-4 w-4" />
                </button>
              </Tooltip>
              <Tooltip label={note.isPinned ? 'Unpin Note' : 'Pin Note'}>
                <button
                  type="button"
                  onClick={onTogglePin}
                  className={cn(
                    'flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors @[460px]:h-8 @[460px]:w-8',
                    note.isPinned
                      ? 'bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]'
                      : 'text-[var(--on-surface-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)]'
                  )}
                >
                  <Bookmark
                    className={cn('h-4 w-4', note.isPinned && 'fill-current')}
                  />
                </button>
              </Tooltip>
              {note.deletedAt ? (
                <>
                  <Tooltip label="Restore Note">
                    <button
                      type="button"
                      onClick={onRestoreNote}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--accent-green)] transition-colors hover:bg-[var(--accent-green)]/15 @[460px]:h-8 @[460px]:w-8"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </Tooltip>
                  <Tooltip label="Delete Forever">
                    <button
                      type="button"
                      onClick={onDeleteNotePermanently}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--accent-red)] transition-colors hover:bg-[var(--accent-red)]/15 @[460px]:h-8 @[460px]:w-8"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </Tooltip>
                </>
              ) : (
                <Tooltip label="Move to Trash">
                  <button
                    type="button"
                    onClick={onTrashNote}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--accent-red)]/15 hover:text-[var(--accent-red)] @[460px]:h-8 @[460px]:w-8"
                  >
                    <Trash2 className="h-4 w-4" />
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
          <div className="flex flex-col gap-1.5 border-b border-[var(--border-hairline)] px-5 pt-2.5 pb-2.5">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full border-0 bg-transparent p-0 text-[20px] leading-[26px] font-semibold tracking-[-0.024em] text-[var(--on-surface)] placeholder:text-[var(--on-surface-subtle)] focus:outline-none"
            />

            <div className="flex flex-col gap-1.5 text-[11px] @[520px]:flex-row @[520px]:flex-wrap @[520px]:items-center @[520px]:gap-2">
              <div className="flex items-center gap-1.5">
                <PopoverSelect
                  value={note.notebookId ?? ''}
                  options={notebookOptions}
                  onChange={(val) => onChangeNotebook(val || null)}
                />

                <span className="text-[var(--on-surface-subtle)]/50" aria-hidden="true">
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
                        'inline-flex items-center justify-center gap-1 rounded-full border pl-2 pr-1.5 pt-[4px] pb-[3px] text-[10.5px] leading-none font-medium transition-colors hover:border-[var(--on-surface-subtle)]/60 hover:text-[var(--on-surface)]',
                        color.pill
                      )}
                    >
                      <span>{tag.name}</span>
                      <button
                        type="button"
                        onClick={() => void onRemoveTag(tag.id)}
                        aria-label={`Remove ${tag.name}`}
                        className="inline-flex cursor-pointer items-center justify-center rounded-full opacity-45 transition-opacity hover:text-[var(--on-surface)] hover:opacity-100"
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
                      className="h-5 w-20 rounded bg-transparent px-1.5 text-[11px] text-[var(--on-surface)] placeholder:text-[var(--on-surface-subtle)] transition-[width,background-color] duration-150 hover:placeholder:text-[var(--on-surface-muted)] focus:w-28 focus:bg-[var(--surface-input)] focus:outline-none"
                    />
                  </form>

                  {tagMenuOpen && tagSuggestions.length > 0 && (
                    <div
                      style={{ boxShadow: 'var(--shadow-popover)' }}
                      className="animate-pop absolute top-full left-0 z-50 mt-1 w-44 overflow-hidden rounded-lg border border-[var(--border-pill)] bg-[var(--surface-popover)] p-1 backdrop-blur-md"
                    >
                      {tagSuggestions.map((tag) => {
                        const color = getTagColor(tag.name)
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault()
                              void handleAddTagValue(tag.name)
                            }}
                            className="flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1 text-left text-xs text-[var(--on-surface-muted)] transition-colors hover:bg-[var(--surface-elevated)] hover:text-[var(--on-surface)]"
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className={cn(
                                  'h-2 w-2 shrink-0 rounded-full',
                                  color.dot
                                )}
                              />
                              <span className="truncate">{tag.name}</span>
                            </span>
                            <span className="font-mono text-[10px] tabular-nums text-[var(--on-surface-subtle)]">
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

          {/* Split Editor & Preview: instant layout reflow (zero multi-frame text re-wrap) with crisp opacity fade */}
          <div
            ref={splitContainerRef}
            className="flex min-h-0 flex-1 overflow-hidden"
          >
            <div
              ref={editorWrapRef}
              aria-hidden={viewMode === 'preview'}
              style={{
                flexGrow:
                  viewMode === 'editor'
                    ? 100
                    : viewMode === 'split'
                      ? splitRatio
                      : 0,
                flexShrink: 1,
                flexBasis: '0px'
              }}
              className={cn(
                'h-full min-h-0 min-w-0 overflow-hidden bg-[var(--surface)] transition-opacity duration-150 ease-out',
                viewMode === 'preview'
                  ? 'pointer-events-none opacity-0'
                  : 'opacity-100'
              )}
            >
              <div
                className="h-full"
                style={
                  lockedWidths.editor
                    ? { width: lockedWidths.editor }
                    : undefined
                }
              >
                <CodeMirror
                  value={draftBody}
                  height="100%"
                  className="h-full"
                  theme={isDark ? darkEditorTheme : lightEditorTheme}
                  extensions={editorExtensions}
                  basicSetup={{
                    lineNumbers: true,
                    highlightActiveLineGutter: true,
                    highlightActiveLine: true,
                    highlightSelectionMatches: false,
                    foldGutter: false,
                    autocompletion: false
                  }}
                  onChange={(value) => onBodyChange(value)}
                />
              </div>
            </div>

            <ResizeHandle
              onResize={(deltaX) => {
                const totalWidth = splitContainerRef.current?.clientWidth
                if (!totalWidth) return
                const deltaPct = (deltaX / totalWidth) * 100
                setSplitRatio((prev) =>
                  Math.min(75, Math.max(25, prev + deltaPct))
                )
              }}
              onReset={() => setSplitRatio(50)}
              className={cn(
                'transition-opacity duration-150 ease-out',
                viewMode === 'split'
                  ? 'w-px opacity-100'
                  : 'pointer-events-none w-0 opacity-0'
              )}
            />

            <div
              aria-hidden={viewMode === 'editor'}
              style={{
                flexGrow:
                  viewMode === 'preview'
                    ? 100
                    : viewMode === 'split'
                      ? 100 - splitRatio
                      : 0,
                flexShrink: 1,
                flexBasis: '0px'
              }}
              className={cn(
                'h-full min-h-0 min-w-0 overflow-hidden bg-[var(--surface)] transition-opacity duration-150 ease-out',
                viewMode === 'editor'
                  ? 'pointer-events-none opacity-0'
                  : 'opacity-100'
              )}
            >
              <div
                className="h-full"
                style={
                  lockedWidths.preview
                    ? { width: lockedWidths.preview }
                    : undefined
                }
              >
                <MarkdownPreview
                  content={draftBody}
                  onContentChange={onBodyChange}
                  scrollRef={previewScrollRef}
                />
              </div>
            </div>
          </div>

          {/* Whisper-Quiet Bottom Status Bar (h-9 aligned horizontally with Sidebar footer) */}
          <footer className="flex h-9 shrink-0 items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--surface)] px-4 text-[11px] tabular-nums text-[var(--on-surface-subtle)] select-none">
            <div className="flex items-center gap-3">
              {vimEnabled && (
                <span
                  className={cn(
                    'inline-flex items-center justify-center rounded px-1.5 pt-[2.5px] pb-[2px] font-mono text-[10px] leading-none font-semibold tracking-wider',
                    vimMode === 'INSERT'
                      ? 'bg-[var(--accent-green)]/15 text-[var(--accent-green)]'
                      : vimMode === 'VISUAL' ||
                          vimMode === 'V-LINE' ||
                          vimMode === 'V-BLOCK'
                        ? 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]'
                        : vimMode === 'REPLACE'
                          ? 'bg-[var(--accent-red)]/15 text-[var(--accent-red)]'
                          : 'bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]'
                  )}
                >
                  {vimMode}
                </span>
              )}
              <span>
                {stats.words} {stats.words === 1 ? 'word' : 'words'}
              </span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span>{stats.chars} chars</span>
              <span
                aria-hidden="true"
                className="hidden opacity-40 @[460px]:inline"
              >
                ·
              </span>
              <span className="hidden @[460px]:inline">
                {stats.lines} {stats.lines === 1 ? 'line' : 'lines'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full transition-colors',
                    saveState === 'saving'
                      ? 'bg-[var(--accent-amber)]'
                      : 'bg-[var(--accent-green)]/80'
                  )}
                />
                <span>{saveState === 'saving' ? 'Saving…' : 'Saved'}</span>
              </span>
              <span
                aria-hidden="true"
                className="hidden opacity-40 @[520px]:inline"
              >
                ·
              </span>
              <Tooltip
                label={vimEnabled ? 'Disable Vim Mode' : 'Enable Vim Mode'}
              >
                <button
                  type="button"
                  onClick={() => setVimEnabled((v) => !v)}
                  className={cn(
                    'inline-flex h-5 cursor-pointer items-center justify-center rounded px-1.5 font-mono text-[10px] font-semibold tracking-wider transition-colors',
                    vimEnabled
                      ? 'bg-[var(--surface-elevated)] text-[var(--on-surface)] hover:bg-[var(--surface-hover)]'
                      : 'text-[var(--on-surface-subtle)] opacity-60 hover:bg-[var(--surface-hover)] hover:text-[var(--on-surface)] hover:opacity-100'
                  )}
                >
                  VIM
                </button>
              </Tooltip>
              <span
                aria-hidden="true"
                className="hidden opacity-40 @[560px]:inline"
              >
                ·
              </span>
              <span className="hidden font-mono text-[10.5px] @[560px]:inline">
                Markdown · UTF-8
              </span>
            </div>
          </footer>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center select-none">
          <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--on-surface-subtle)]">
            <FileText className="h-5 w-5" />
          </div>
          <p className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--on-surface)]">
            No note selected
          </p>
          <p className="mt-1 max-w-xs text-[12px] text-[var(--on-surface-subtle)]">
            Select a note from the list or start a fresh Markdown note.
          </p>
          <Button onClick={onCreateNote} className="mt-4 gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            New Note
          </Button>
        </div>
      )}
    </main>
  )
}
