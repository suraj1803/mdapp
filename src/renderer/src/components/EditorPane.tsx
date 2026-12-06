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

export type EditorViewMode = 'editor' | 'split' | 'preview'

const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#0B0B0D',
      color: '#D0D0D7',
      fontSize: '13px'
    },
    '.cm-scroller': {
      fontFamily:
        "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      lineHeight: '24px',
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
      fontSize: '12px',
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

// QuillMark v2 syntax palette
const markdownHighlightStyle = HighlightStyle.define([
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

const editorExtensions = [
  markdown(),
  syntaxHighlighting(markdownHighlightStyle),
  EditorView.lineWrapping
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
      return <PlayCircle className={cn(className, 'text-[#60A5FA]')} />
    case 'on_hold':
      return <PauseCircle className={cn(className, 'text-[#FBBF24]')} />
    case 'completed':
      return <CheckCircle2 className={cn(className, 'text-[#34D399]')} />
    case 'dropped':
      return <XCircle className={cn(className, 'text-[#F87171]')} />
    default:
      return <Circle className={cn(className, 'text-[#6E6E78]')} />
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
  onDeleteNote: () => void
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
  onDeleteNote,
  onCreateNote
}: EditorPaneProps) {
  const [tagMenuOpen, setTagMenuOpen] = useState(false)
  const [newTag, setNewTag] = useState('')
  const tagPopoverRef = useRef<HTMLDivElement>(null)
  const splitContainerRef = useRef<HTMLDivElement>(null)
  const [isSplitting, setIsSplitting] = useState(false)
  const [splitRatio, setSplitRatio] = useState<number>(() => {
    const saved = Number(localStorage.getItem('quillmark:split-ratio'))
    return saved >= 25 && saved <= 75 ? saved : 50
  })

  useEffect(() => {
    localStorage.setItem('quillmark:split-ratio', String(splitRatio))
  }, [splitRatio])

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
        icon: <Folder className="h-3.5 w-3.5 text-[#6E6E78]" />
      },
      ...notebooks.map((nb) => ({
        value: nb.id,
        label: nb.name,
        icon: <Folder className="h-3.5 w-3.5 text-[#94949E]" />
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
    <main className="@container flex min-w-0 flex-1 flex-col bg-[#0B0B0D]">
      {/* Top Toolbar */}
      <header className="grid h-12 shrink-0 grid-cols-3 items-center px-3.5">
        <div className="flex items-center gap-1 justify-self-start">
          <Tooltip label={zenMode ? 'Exit Focus Mode' : 'Expand Editor'}>
            <button
              type="button"
              onClick={onToggleZenMode}
              aria-label="Expand editor"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#94949E] transition-colors hover:bg-[#24242E] hover:text-white active:bg-[#2E2E3A]"
            >
              {zenMode ? (
                <Minimize2 className="h-[18px] w-[18px]" />
              ) : (
                <Maximize2 className="h-[18px] w-[18px]" />
              )}
            </button>
          </Tooltip>

          <Tooltip label="Previous Note">
            <button
              type="button"
              disabled={!canGoBack}
              onClick={onGoBack}
              aria-label="Back"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#94949E] transition-colors hover:bg-[#24242E] hover:text-white active:bg-[#2E2E3A] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#94949E]"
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
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#94949E] transition-colors hover:bg-[#24242E] hover:text-white active:bg-[#2E2E3A] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#94949E]"
            >
              <ArrowRight className="h-[18px] w-[18px]" />
            </button>
          </Tooltip>

          {note && saveState === 'saving' && (
            <span className="ml-1 text-[11px] text-[#6E6E78]">Saving…</span>
          )}
        </div>

        {/* 3-Way View Mode Toggle (Rounded Border, Flush Dividers) */}
        <div
          role="tablist"
          aria-label="Editor view mode"
          className="inline-flex items-center divide-x divide-[#212128] justify-self-center overflow-hidden rounded-md border border-[#212128] bg-[#17171C]"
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
                    'relative inline-flex h-8 w-12 cursor-pointer items-center justify-center rounded-none transition-colors',
                    active
                      ? 'bg-[#2A2E3D] text-white'
                      : 'text-[#8C8C98] hover:bg-[#22222C] hover:text-white'
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {active && (
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#60A5FA]" />
                  )}
                </button>
              </Tooltip>
            )
          })}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1 justify-self-end">
          {note && (
            <>
              <Tooltip label="Export Markdown">
                <button
                  type="button"
                  onClick={() => void onExportNote()}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#94949E] transition-colors hover:bg-[#24242E] hover:text-white active:bg-[#2E2E3A]"
                >
                  <Download className="h-[18px] w-[18px]" />
                </button>
              </Tooltip>
              <Tooltip label={note.isPinned ? 'Unpin Note' : 'Pin Note'}>
                <button
                  type="button"
                  onClick={onTogglePin}
                  className={cn(
                    'flex h-9 w-9 cursor-pointer items-center justify-center rounded-md transition-colors',
                    note.isPinned
                      ? 'bg-[#60A5FA]/20 text-[#60A5FA] hover:bg-[#60A5FA]/30'
                      : 'text-[#94949E] hover:bg-[#24242E] hover:text-white active:bg-[#2E2E3A]'
                  )}
                >
                  <Bookmark
                    className={cn('h-[18px] w-[18px]', note.isPinned && 'fill-current')}
                  />
                </button>
              </Tooltip>
              <Tooltip label="Delete Note">
                <button
                  type="button"
                  onClick={onDeleteNote}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[#94949E] transition-colors hover:bg-[#F87171]/20 hover:text-[#F87171] active:bg-[#F87171]/30"
                >
                  <Trash2 className="h-[18px] w-[18px]" />
                </button>
              </Tooltip>
            </>
          )}
        </div>
      </header>

      {note ? (
        <>
          {/* Compact Note Header (QuillMark v2) */}
          <div className="flex flex-col gap-1.5 border-b border-[#212128] px-5 pt-1.5 pb-2.5">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full border-0 bg-transparent p-0 text-[20px] leading-[26px] font-semibold tracking-[-0.025em] text-[#ECECEF] placeholder:text-[#6E6E78] focus:outline-none"
            />

            <div className="flex flex-col gap-1.5 text-[11px] lg:@[520px]:flex-row lg:@[520px]:flex-wrap lg:@[520px]:items-center lg:@[520px]:gap-2">
              <div className="flex items-center gap-2">
                <PopoverSelect
                  value={note.notebookId ?? ''}
                  options={notebookOptions}
                  onChange={(val) => onChangeNotebook(val || null)}
                />

                <span className="text-[#212128]" aria-hidden="true">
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
                        'group/tag inline-flex h-[19px] items-center gap-1 rounded-full border px-2 text-[10.5px] leading-none font-medium transition-colors hover:border-[#4A4D5A] hover:text-[#ECECEF]',
                        color.pill
                      )}
                    >
                      <span>{tag.name}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveTag(tag.id)}
                        title={`Remove ${tag.name}`}
                        className="-mr-1 hidden cursor-pointer text-[#8C909E] hover:text-white group-hover/tag:inline-flex"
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
                      className="h-5 w-20 rounded bg-transparent px-1 text-[11px] text-[#ECECEF] placeholder:text-[#6E6E78] transition-colors hover:text-[#94949E] focus:w-28 focus:bg-[#17171C] focus:outline-none"
                    />
                  </form>

                  {tagMenuOpen && tagSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 z-50 mt-1 w-44 overflow-hidden rounded-lg border border-[#212128] bg-[#131317]/95 p-1 shadow-2xl backdrop-blur-md">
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
                            className="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left text-xs text-[#94949E] transition-colors hover:bg-[#1A1A20] hover:text-[#ECECEF]"
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={cn('h-2 w-2 rounded-full', color.dot)}
                              />
                              <span className="truncate">{tag.name}</span>
                            </span>
                            <span className="font-mono text-[10px] text-[#6E6E78]">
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
                style={
                  viewMode === 'split'
                    ? { width: `${splitRatio}%`, flex: 'none' }
                    : undefined
                }
                className={cn(
                  'min-h-0 min-w-0 overflow-hidden bg-[#0B0B0D]',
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
                  theme={editorTheme}
                  extensions={editorExtensions}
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
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[#0B0B0D]">
                <MarkdownPreview content={draftBody} />
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-[#94949E]">No note selected</p>
          <Button onClick={onCreateNote} className="mt-4">
            New Note
          </Button>
        </div>
      )}
    </main>
  )
}
