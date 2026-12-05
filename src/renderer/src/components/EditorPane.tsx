import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as lezerTags } from '@lezer/highlight'
import {
  BookMarked,
  CheckCircle2,
  Circle,
  Columns2,
  Eye,
  Maximize2,
  Minimize2,
  PauseCircle,
  Pencil,
  Pin,
  PlayCircle,
  Plus,
  Tag as TagIcon,
  Trash2,
  X,
  XCircle
} from 'lucide-react'
import type { Note, Notebook, NoteStatus, Tag } from '../../../shared/types'
import { cn } from '../lib/utils'
import { getTagColor, STATUS_ITEMS } from '../utils/colors'
import { MarkdownPreview } from './MarkdownPreview'
import { Button } from './ui/button'
import { PopoverSelect, type PopoverSelectOption } from './ui/popover-select'

export type EditorViewMode = 'editor' | 'split' | 'preview'

const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#09090b',
      color: '#e4e4e7',
      fontSize: '13.5px'
    },
    '.cm-scroller': {
      fontFamily:
        "'Geist Mono Variable', 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      lineHeight: '1.75',
      paddingTop: '18px',
      paddingBottom: '56px'
    },
    '.cm-content': {
      caretColor: '#fafafa',
      paddingLeft: '16px',
      paddingRight: '24px'
    },
    '.cm-gutters': {
      backgroundColor: '#09090b',
      color: '#3f3f46',
      borderRight: '1px solid rgba(255, 255, 255, 0.055)',
      minWidth: '46px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#a1a1aa'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(255, 255, 255, 0.028)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(122, 162, 247, 0.25) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#fafafa'
    }
  },
  { dark: true }
)

// Tokyo Night Dark syntax palette harmonized with the #09090b canvas
const markdownHighlightStyle = HighlightStyle.define([
  { tag: lezerTags.heading1, color: '#7aa2f7', fontWeight: '700', fontSize: '1.25em' },
  { tag: lezerTags.heading2, color: '#bb9af7', fontWeight: '600', fontSize: '1.12em' },
  { tag: lezerTags.heading3, color: '#7dcfff', fontWeight: '600', fontSize: '1.04em' },
  { tag: lezerTags.heading, color: '#7aa2f7', fontWeight: '600' },
  { tag: lezerTags.strong, color: '#fafafa', fontWeight: '700' },
  { tag: lezerTags.emphasis, color: '#e0af68', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#7dcfff', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#7dcfff' },
  { tag: lezerTags.monospace, color: '#9ece6a' },
  { tag: lezerTags.quote, color: '#9aa5ce', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#f7768e' },
  { tag: lezerTags.meta, color: '#565f89' },
  { tag: lezerTags.keyword, color: '#bb9af7' },
  { tag: lezerTags.string, color: '#9ece6a' },
  { tag: lezerTags.number, color: '#ff9e64' },
  { tag: lezerTags.comment, color: '#565f89', fontStyle: 'italic' }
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
      return <PlayCircle className={cn(className, 'text-emerald-400')} />
    case 'on_hold':
      return <PauseCircle className={cn(className, 'text-amber-400')} />
    case 'completed':
      return <CheckCircle2 className={cn(className, 'text-sky-400')} />
    case 'dropped':
      return <XCircle className={cn(className, 'text-rose-400')} />
    default:
      return <Circle className={cn(className, 'text-zinc-500')} />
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

  // Close tag popover on outside click or Escape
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

  // Close tag menu when switching notes
  useEffect(() => {
    setTagMenuOpen(false)
    setNewTag('')
  }, [note?.id])

  const notebookOptions = useMemo<PopoverSelectOption<string>[]>(
    () => [
      {
        value: '',
        label: 'No Notebook',
        icon: <BookMarked className="h-3.5 w-3.5 text-zinc-500" />
      },
      ...notebooks.map((nb) => ({
        value: nb.id,
        label: nb.name,
        icon: <BookMarked className="h-3.5 w-3.5 text-zinc-400" />
      }))
    ],
    [notebooks]
  )

  const statusOptions = useMemo<PopoverSelectOption<NoteStatus>[]>(
    () => [
      {
        value: 'none',
        label: 'No Status',
        icon: <StatusIcon status="none" />
      },
      ...STATUS_ITEMS.map((item) => ({
        value: item.value,
        label: item.label,
        icon: <StatusIcon status={item.value} />
      }))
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
    const lines = draftBody ? draftBody.split('\n').length : 1
    return { words, lines }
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
    <main className="flex min-w-0 flex-1 flex-col bg-[#09090b]">
      {/* Top Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.07] px-4">
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleZenMode}
            title={zenMode ? 'Exit focus mode' : 'Focus mode'}
          >
            {zenMode ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>

          {note && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors',
                  saveState === 'saving' ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400/80'
                )}
              />
              <span>{saveState === 'saving' ? 'Saving…' : 'Saved'}</span>
            </span>
          )}
        </div>

        {/* Center Segmented Mode Tabs */}
        <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0e0e11] p-0.5">
          {(
            [
              { id: 'editor', label: 'Edit', icon: Pencil },
              { id: 'split', label: 'Split', icon: Columns2 },
              { id: 'preview', label: 'Preview', icon: Eye }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = viewMode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeViewMode(tab.id)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                  active
                    ? 'bg-white/[0.09] text-zinc-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-zinc-500 hover:text-zinc-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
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
          {/* Editorial Document Header */}
          <div className="border-b border-white/[0.07] px-8 pt-7 pb-5">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full bg-transparent text-[28px] leading-tight font-semibold tracking-[-0.03em] text-zinc-50 placeholder:text-zinc-700 focus:outline-none"
            />

            {/* Properties & Tactile Tag Bar */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <PopoverSelect
                value={note.notebookId ?? ''}
                options={notebookOptions}
                onChange={(val) => onChangeNotebook(val || null)}
              />

              <PopoverSelect
                value={note.status}
                options={statusOptions}
                onChange={(val) => onChangeStatus(val)}
              />

              {/* Tag Pills + Interactive Add Tag Popover */}
              <div className="flex flex-wrap items-center gap-1.5 pl-1">
                {note.tags.map((tag) => {
                  const color = getTagColor(tag.name)
                  return (
                    <span
                      key={tag.id}
                      className={cn(
                        'group/tag inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium transition-all',
                        color.pill
                      )}
                    >
                      <span
                        className={cn('h-1.5 w-1.5 shrink-0 rounded-full', color.dot)}
                      />
                      <span>{tag.name}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveTag(tag.id)}
                        title={`Remove ${tag.name}`}
                        className="-mr-1 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full opacity-45 transition-all hover:bg-white/15 hover:opacity-100"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  )
                })}

                {/* + Tag Trigger & Autocomplete Popover */}
                <div ref={tagPopoverRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setTagMenuOpen((open) => !open)}
                    className={cn(
                      'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium transition-all',
                      tagMenuOpen
                        ? 'border-white/[0.18] bg-white/[0.08] text-zinc-100'
                        : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:border-white/[0.15] hover:bg-white/[0.05] hover:text-zinc-200'
                    )}
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tag</span>
                  </button>

                  {tagMenuOpen && (
                    <div className="absolute top-full left-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-white/[0.1] bg-[#0e0e11]/95 p-1.5 shadow-2xl backdrop-blur-md">
                      <form onSubmit={handleTagSubmit} className="relative">
                        <TagIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3 w-3 -translate-y-1/2 text-zinc-500" />
                        <input
                          type="text"
                          autoFocus
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          placeholder="Create or pick tag…"
                          className="h-8 w-full rounded-lg border border-white/[0.08] bg-[#09090b] pr-2.5 pl-7 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-white/[0.2] focus:outline-none"
                        />
                      </form>

                      {tagSuggestions.length > 0 && (
                        <div className="mt-1.5 space-y-0.5">
                          <div className="px-2 py-1 text-[10px] font-medium text-zinc-500">
                            Existing tags
                          </div>
                          {tagSuggestions.map((tag) => {
                            const color = getTagColor(tag.name)
                            return (
                              <button
                                key={tag.id}
                                type="button"
                                onClick={() => handleAddTagValue(tag.name)}
                                className="flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-xs text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-zinc-50"
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className={cn(
                                      'h-1.5 w-1.5 rounded-full',
                                      color.dot
                                    )}
                                  />
                                  <span>{tag.name}</span>
                                </span>
                                <span className="font-mono text-[10px] text-zinc-600">
                                  {tag.noteCount}
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      )}

                      {newTag.trim() && (
                        <button
                          type="button"
                          onClick={() => handleAddTagValue(newTag)}
                          className="mt-1 flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs text-zinc-200 transition-colors hover:bg-white/[0.07]"
                        >
                          <Plus className="h-3 w-3 text-emerald-400" />
                          <span>
                            Create{' '}
                            <span className="font-medium text-white">
                              “{newTag.trim().replace(/^#+/, '')}”
                            </span>
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Editor / Split / Preview Canvas */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {(viewMode === 'editor' || viewMode === 'split') && (
              <div
                className={cn(
                  'min-h-0 min-w-0 flex-1 overflow-hidden',
                  viewMode === 'split' && 'border-r border-white/[0.07]'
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
                    foldGutter: true,
                    autocompletion: false
                  }}
                  onChange={(value) => onBodyChange(value)}
                />
              </div>
            )}

            {(viewMode === 'preview' || viewMode === 'split') && (
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[#09090b]">
                <MarkdownPreview content={draftBody} />
              </div>
            )}
          </div>

          {/* Subtle Developer Status Footer */}
          <div className="flex h-7 shrink-0 items-center justify-between border-t border-white/[0.06] bg-[#0a0a0c] px-4 font-mono text-[10.5px] text-zinc-600 select-none">
            <div className="flex items-center gap-3">
              <span>{stats.words} words</span>
              <span>{stats.lines} lines</span>
            </div>
            <span>Markdown · UTF-8</span>
          </div>
        </>
      ) : (
        <div className="dot-pattern flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-zinc-200">No note selected</p>
          <p className="mt-1 text-xs text-zinc-500">
            Select a note, press <kbd className="kbd">Ctrl K</kbd> to jump, or create a new one.
          </p>
          <Button onClick={onCreateNote} className="mt-4">
            New Note
          </Button>
        </div>
      )}
    </main>
  )
}
