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

export type EditorViewMode = 'editor' | 'split' | 'preview'

const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#0B0B0D',
      color: '#ECECEF',
      fontSize: '13.5px'
    },
    '.cm-scroller': {
      fontFamily:
        "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      lineHeight: '24px',
      paddingTop: '14px',
      paddingBottom: '64px'
    },
    '.cm-content': {
      caretColor: '#60A5FA',
      paddingLeft: '8px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#0B0B0D',
      color: '#7C7C86',
      borderRight: 'none',
      minWidth: '40px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#ECECEF'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(28, 28, 34, 0.7)',
      boxShadow: 'inset 2px 0 0 #60A5FA'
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

// QuillMark Stitch syntax palette: #F472B6 headings, #60A5FA bold/links, #34D399 strings
const markdownHighlightStyle = HighlightStyle.define([
  { tag: lezerTags.heading1, color: '#F472B6', fontWeight: '600', fontSize: '1.2em' },
  { tag: lezerTags.heading2, color: '#F472B6', fontWeight: '600', fontSize: '1.1em' },
  { tag: lezerTags.heading3, color: '#F472B6', fontWeight: '600' },
  { tag: lezerTags.heading, color: '#F472B6', fontWeight: '600' },
  { tag: lezerTags.strong, color: '#60A5FA', fontWeight: '600' },
  { tag: lezerTags.emphasis, color: '#ECECEF', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#60A5FA', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#60A5FA' },
  { tag: lezerTags.monospace, color: '#34D399' },
  { tag: lezerTags.quote, color: '#9A9AA4', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#60A5FA' },
  { tag: lezerTags.meta, color: '#7C7C86' },
  { tag: lezerTags.keyword, color: '#A78BFA' },
  { tag: lezerTags.string, color: '#34D399' },
  { tag: lezerTags.comment, color: '#7C7C86', fontStyle: 'italic' }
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
      return <Circle className={cn(className, 'text-[#7C7C86]')} />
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
        icon: <Folder className="h-3.5 w-3.5 text-[#7C7C86]" />
      },
      ...notebooks.map((nb) => ({
        value: nb.id,
        label: nb.name,
        icon: <Folder className="h-3.5 w-3.5 text-[#9A9AA4]" />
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
    <main className="flex min-w-0 flex-1 flex-col bg-[#0B0B0D]">
      {/* Top Toolbar (QuillMark 3-column grid so mode tabs are dead-center) */}
      <header className="grid h-12 shrink-0 grid-cols-3 items-center px-4">
        <div className="flex items-center gap-1 justify-self-start">
          <button
            type="button"
            onClick={onToggleZenMode}
            aria-label="Expand editor"
            title={zenMode ? 'Exit focus mode' : 'Expand editor'}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#9A9AA4] transition-colors hover:bg-[#1C1C22] hover:text-[#ECECEF]"
          >
            {zenMode ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            disabled={!canGoBack}
            onClick={onGoBack}
            aria-label="Back"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#9A9AA4] transition-colors hover:bg-[#1C1C22] hover:text-[#ECECEF] disabled:cursor-default disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={!canGoForward}
            onClick={onGoForward}
            aria-label="Forward"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#7C7C86] transition-colors hover:bg-[#1C1C22] hover:text-[#ECECEF] disabled:cursor-default disabled:opacity-30"
          >
            <ArrowRight className="h-4 w-4" />
          </button>

          {note && saveState === 'saving' && (
            <span className="ml-1 text-[11px] text-[#7C7C86]">Saving…</span>
          )}
        </div>

        {/* 3-Way View Mode Toggle (Dead Center) */}
        <div
          role="tablist"
          aria-label="Editor view mode"
          className="inline-flex items-center gap-0.5 justify-self-center rounded-lg border border-[#232329] bg-[#19191E] p-0.5"
        >
          {(
            [
              { id: 'editor', title: 'Editor view', icon: Pencil },
              { id: 'split', title: 'Split view', icon: Columns2 },
              { id: 'preview', title: 'Preview view', icon: Eye }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = viewMode === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                title={tab.title}
                onClick={() => onChangeViewMode(tab.id)}
                className={cn(
                  'inline-flex h-7 w-9 cursor-pointer items-center justify-center rounded-md transition-colors',
                  active
                    ? 'bg-[#23232B] text-[#ECECEF]'
                    : 'text-[#9A9AA4] hover:text-[#ECECEF]'
                )}
              >
                <Icon className="h-4 w-4" />
              </button>
            )
          })}
        </div>

        {/* Right Note Actions */}
        <div className="flex items-center gap-1 justify-self-end">
          {note && (
            <>
              <button
                type="button"
                onClick={onTogglePin}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
                className={cn(
                  'flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors',
                  note.isPinned
                    ? 'bg-[#60A5FA]/15 text-[#60A5FA]'
                    : 'text-[#9A9AA4] hover:bg-[#1C1C22] hover:text-[#ECECEF]'
                )}
              >
                <Bookmark
                  className={cn('h-4 w-4', note.isPinned && 'fill-current')}
                />
              </button>
              <button
                type="button"
                onClick={onDeleteNote}
                title="Delete note"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#9A9AA4] transition-colors hover:bg-[#F87171]/15 hover:text-[#F87171]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {note ? (
        <>
          {/* Note Header */}
          <div className="flex flex-col gap-2 border-b border-[#232329] px-6 py-3">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full border-0 bg-transparent p-0 text-[22px] leading-[30px] font-semibold tracking-[-0.3px] text-[#ECECEF] placeholder:text-[#7C7C86] focus:outline-none"
            />

            <div className="flex flex-wrap items-center gap-2.5 text-[11.5px]">
              <PopoverSelect
                value={note.notebookId ?? ''}
                options={notebookOptions}
                onChange={(val) => onChangeNotebook(val || null)}
              />

              <PopoverSelect
                value={note.status}
                options={statusOptions}
                placeholder="No Status"
                onChange={(val) => onChangeStatus(val)}
              />

              {/* QuillMark Tinted Rounded Tag Pills */}
              {note.tags.map((tag) => {
                const color = getTagColor(tag.name)
                return (
                  <span
                    key={tag.id}
                    className={cn(
                      'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11.5px] font-medium',
                      color.pill
                    )}
                  >
                    <span>{tag.name}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveTag(tag.id)}
                      title={`Remove ${tag.name}`}
                      className="-mr-0.5 cursor-pointer opacity-60 hover:opacity-100"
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
                    className="h-6 w-24 rounded bg-transparent px-1.5 text-[11.5px] text-[#ECECEF] placeholder:text-[#7C7C86] transition-colors hover:bg-[#1C1C22] focus:bg-[#19191E] focus:outline-none"
                  />
                </form>

                {tagMenuOpen && tagSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 z-50 mt-1 w-44 overflow-hidden rounded-lg border border-[#232329] bg-[#141418]/95 p-1 shadow-2xl backdrop-blur-md">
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
                          className="flex w-full cursor-pointer items-center justify-between rounded px-2 py-1 text-left text-xs text-[#9A9AA4] transition-colors hover:bg-[#1C1C22] hover:text-[#ECECEF]"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={cn('h-2 w-2 rounded-sm', color.dot)}
                            />
                            <span className="truncate">{tag.name}</span>
                          </span>
                          <span className="font-mono text-[10px] text-[#7C7C86]">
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

          {/* Split Editor & Preview */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {(viewMode === 'editor' || viewMode === 'split') && (
              <div
                className={cn(
                  'min-h-0 min-w-0 flex-1 overflow-hidden bg-[#0B0B0D]',
                  viewMode === 'split' && 'border-r border-[#232329]'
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

            {(viewMode === 'preview' || viewMode === 'split') && (
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[#0B0B0D]">
                <MarkdownPreview content={draftBody} />
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-[#9A9AA4]">No note selected</p>
          <Button onClick={onCreateNote} className="mt-4">
            New Note
          </Button>
        </div>
      )}
    </main>
  )
}
