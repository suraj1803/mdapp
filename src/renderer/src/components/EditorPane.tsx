import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as lezerTags } from '@lezer/highlight'
import {
  ArrowLeft,
  ArrowRight,
  Book,
  Check,
  Columns2,
  Eye,
  Maximize2,
  Minimize2,
  Pause,
  Pencil,
  Pin,
  Play,
  Trash2,
  X
} from 'lucide-react'
import type { Note, Notebook, NoteStatus, Tag } from '../../../shared/types'
import { cn } from '../lib/utils'
import { MarkdownPreview } from './MarkdownPreview'
import { Button } from './ui/button'
import { PopoverSelect, type PopoverSelectOption } from './ui/popover-select'

export type EditorViewMode = 'editor' | 'split' | 'preview'

const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#0b0b0d',
      color: '#e4e4e7',
      fontSize: '14.5px'
    },
    '.cm-scroller': {
      fontFamily:
        "'Geist Mono Variable', 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      lineHeight: '1.75',
      paddingTop: '12px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#fafafa',
      paddingLeft: '20px',
      paddingRight: '24px'
    },
    '.cm-line': {
      padding: '1px 0'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(56, 189, 248, 0.25) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#fafafa'
    }
  },
  { dark: true }
)

// Vibrant Markdown syntax highlighting: hot pink headings + sky-blue punctuation + inline code pills
const markdownHighlightStyle = HighlightStyle.define([
  { tag: lezerTags.heading1, color: '#ff5da2', fontWeight: '700', fontSize: '1.5em' },
  { tag: lezerTags.heading2, color: '#ff5da2', fontWeight: '700', fontSize: '1.25em' },
  { tag: lezerTags.heading3, color: '#ff5da2', fontWeight: '600', fontSize: '1.1em' },
  { tag: lezerTags.heading, color: '#ff5da2', fontWeight: '600' },
  { tag: lezerTags.processingInstruction, color: '#38bdf8', fontWeight: '700' },
  { tag: lezerTags.strong, color: '#fafafa', fontWeight: '700' },
  { tag: lezerTags.emphasis, color: '#e4e4e7', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#38bdf8', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#38bdf8' },
  {
    tag: lezerTags.monospace,
    color: '#e4e4e7',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: '4px',
    padding: '1px 4px'
  },
  { tag: lezerTags.quote, color: '#b4b8c4', fontStyle: 'italic' },
  { tag: lezerTags.contentSeparator, color: '#ff5da2', fontWeight: '700' },
  { tag: lezerTags.list, color: '#38bdf8' },
  { tag: lezerTags.meta, color: '#38bdf8' },
  { tag: lezerTags.punctuation, color: '#38bdf8' },
  { tag: lezerTags.keyword, color: '#c084fc' },
  { tag: lezerTags.string, color: '#86efac' },
  { tag: lezerTags.comment, color: '#6b7280', fontStyle: 'italic' }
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
      return (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full bg-[#b4b8c2] text-[#111215]',
            className
          )}
        >
          <Play className="h-2 w-2 translate-x-[0.5px] fill-current" />
        </span>
      )
    case 'on_hold':
      return (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full bg-[#f0a500] text-[#111215]',
            className
          )}
        >
          <Pause className="h-2 w-2 fill-current" />
        </span>
      )
    case 'completed':
      return (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full bg-[#27c96f] text-[#111215]',
            className
          )}
        >
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      )
    case 'dropped':
      return (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full bg-[#f05265] text-[#111215]',
            className
          )}
        >
          <X className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      )
    default:
      return null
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
  onDeleteNote,
  onCreateNote
}: EditorPaneProps) {
  const [tagMenuOpen, setTagMenuOpen] = useState(false)
  const [newTag, setNewTag] = useState('')
  const tagPopoverRef = useRef<HTMLDivElement>(null)

  // Alt+1..5 shortcuts for quick status switching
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
        icon: <Book className="h-3.5 w-3.5 text-[#7c808b]" />
      },
      ...notebooks.map((nb) => ({
        value: nb.id,
        label: nb.name,
        icon: <Book className="h-3.5 w-3.5 text-[#aeb2bc]" />
      }))
    ],
    [notebooks]
  )

  const statusOptions = useMemo<PopoverSelectOption<NoteStatus>[]>(
    () => [
      { value: 'none', label: 'Status', shortcut: 'Alt+1' },
      {
        value: 'active',
        label: 'Active',
        icon: <StatusIcon status="active" />,
        shortcut: 'Alt+2'
      },
      {
        value: 'on_hold',
        label: 'On Hold',
        icon: <StatusIcon status="on_hold" />,
        shortcut: 'Alt+3'
      },
      {
        value: 'completed',
        label: 'Completed',
        icon: <StatusIcon status="completed" />,
        shortcut: 'Alt+4'
      },
      {
        value: 'dropped',
        label: 'Dropped',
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
    <main className="flex min-w-0 flex-1 flex-col bg-[#0b0b0d]">
      {/* Compact Top Toolbar */}
      <div className="flex h-10 shrink-0 items-center justify-between px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleZenMode}
            title={zenMode ? 'Exit focus mode' : 'Expand editor'}
            className="cursor-pointer rounded p-1.5 text-[#8f939e] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            {zenMode ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            disabled={!canGoBack}
            onClick={onGoBack}
            title="Previous note"
            className="cursor-pointer rounded p-1.5 text-[#8f939e] transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-default disabled:opacity-30"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={!canGoForward}
            onClick={onGoForward}
            title="Next note"
            className="cursor-pointer rounded p-1.5 text-[#8f939e] transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-default disabled:opacity-30"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {note && saveState === 'saving' && (
            <span className="ml-1 text-[11px] text-[#6a6e79]">Saving…</span>
          )}
        </div>

        {/* Center Compact Icon-Only Segmented Switcher (Edit | Split | Preview) */}
        <div className="inline-flex items-center overflow-hidden rounded-md border border-[#2c2e36] bg-[#141518]">
          {(
            [
              { id: 'editor', title: 'Editor only', icon: Pencil },
              { id: 'split', title: 'Split view', icon: Columns2 },
              { id: 'preview', title: 'Preview only', icon: Eye }
            ] as const
          ).map((tab, i) => {
            const Icon = tab.icon
            const active = viewMode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                title={tab.title}
                onClick={() => onChangeViewMode(tab.id)}
                className={cn(
                  'cursor-pointer px-3 py-1.5 transition-colors',
                  i === 1 && 'border-x border-[#2c2e36]',
                  active
                    ? 'bg-[#32343c] text-white'
                    : 'text-[#8b8e98] hover:bg-white/[0.05] hover:text-white'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            )
          })}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1">
          {note && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={onTogglePin}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
                className={cn(
                  note.isPinned &&
                    'bg-amber-500/12 text-amber-400 hover:bg-amber-500/20 hover:text-amber-300'
                )}
              >
                <Pin className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="destructive"
                size="icon"
                onClick={onDeleteNote}
                title="Delete note"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {note ? (
        <>
          {/* Compact Title + Borderless Inline Metadata Row */}
          <div className="px-6 pt-1 pb-2.5">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full bg-transparent text-[19px] leading-snug font-medium tracking-tight text-[#eceef2] placeholder:text-[#5d6069] focus:outline-none"
            />

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <PopoverSelect
                value={note.notebookId ?? ''}
                options={notebookOptions}
                onChange={(val) => onChangeNotebook(val || null)}
              />

              <PopoverSelect
                value={note.status}
                options={statusOptions}
                placeholder="Status"
                className={note.status === 'none' ? 'opacity-65' : undefined}
                onChange={(val) => onChangeStatus(val)}
              />

              {/* Subtle Monochrome Tag Pills */}
              {note.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex h-5 items-center gap-1 rounded-full border border-[#32343d] bg-[#22242a] px-2 text-[11px] font-medium text-[#c0c4ce]"
                >
                  <span>{tag.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveTag(tag.id)}
                    title={`Remove ${tag.name}`}
                    className="-mr-0.5 cursor-pointer opacity-55 hover:opacity-100"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}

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
                    className="h-6 w-24 rounded bg-transparent px-1.5 text-[12px] text-[#d4d7df] placeholder:text-[#5f636e] transition-colors hover:bg-white/[0.04] focus:bg-white/[0.06] focus:outline-none"
                  />
                </form>

                {tagMenuOpen && tagSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 z-50 mt-1 w-44 overflow-hidden rounded-lg border border-white/[0.12] bg-[#16171a]/95 p-1 shadow-2xl backdrop-blur-md">
                    {tagSuggestions.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          handleAddTagValue(tag.name)
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1 text-left text-xs text-[#c7cbd4] transition-colors hover:bg-white/[0.07] hover:text-white"
                      >
                        <span className="truncate">{tag.name}</span>
                        <span className="font-mono text-[10px] text-[#6d7078]">
                          {tag.noteCount}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Gutter-Free Editor / Split / Preview Canvas */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {(viewMode === 'editor' || viewMode === 'split') && (
              <div
                className={cn(
                  'min-h-0 min-w-0 flex-1 overflow-hidden',
                  viewMode === 'split' && 'border-r border-[#222429]'
                )}
              >
                <CodeMirror
                  value={draftBody}
                  height="100%"
                  className="h-full"
                  theme={editorTheme}
                  extensions={editorExtensions}
                  basicSetup={{
                    lineNumbers: false,
                    highlightActiveLineGutter: false,
                    highlightActiveLine: false,
                    foldGutter: false,
                    autocompletion: false
                  }}
                  onChange={(value) => onBodyChange(value)}
                />
              </div>
            )}

            {(viewMode === 'preview' || viewMode === 'split') && (
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[#0b0b0d]">
                <MarkdownPreview
                  content={draftBody}
                  createdAt={note.createdAt}
                  updatedAt={note.updatedAt}
                  showMeta={viewMode === 'preview'}
                />
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-[#9ea3ae]">No note selected</p>
          <Button onClick={onCreateNote} className="mt-4">
            New Note
          </Button>
        </div>
      )}
    </main>
  )
}
