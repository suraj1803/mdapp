import { useMemo, useState, type FormEvent } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as lezerTags } from '@lezer/highlight'
import {
  BookOpen,
  Check,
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
  Trash2,
  X,
  XCircle
} from 'lucide-react'
import type { Note, Notebook, NoteStatus } from '../../../shared/types'
import { cn } from '../lib/utils'
import { getTagColor, STATUS_ITEMS } from '../utils/colors'
import { MarkdownPreview } from './MarkdownPreview'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { PopoverSelect, type PopoverSelectOption } from './ui/popover-select'

export type EditorViewMode = 'editor' | 'split' | 'preview'

const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#09090b',
      color: '#e4e4e7',
      fontSize: '14px'
    },
    '.cm-scroller': {
      fontFamily:
        "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace",
      lineHeight: '1.75',
      paddingTop: '16px',
      paddingBottom: '56px'
    },
    '.cm-content': {
      caretColor: '#fafafa',
      paddingLeft: '12px',
      paddingRight: '20px'
    },
    '.cm-gutters': {
      backgroundColor: '#09090b',
      color: '#52525b',
      borderRight: '1px solid #18181b',
      minWidth: '44px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#a1a1aa'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(255, 255, 255, 0.035)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(161, 161, 170, 0.25) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#fafafa'
    }
  },
  { dark: true }
)

const markdownHighlightStyle = HighlightStyle.define([
  { tag: lezerTags.heading1, color: '#fafafa', fontWeight: '700', fontSize: '1.3em' },
  { tag: lezerTags.heading2, color: '#f4f4f5', fontWeight: '700', fontSize: '1.15em' },
  { tag: lezerTags.heading3, color: '#e4e4e7', fontWeight: '600', fontSize: '1.05em' },
  { tag: lezerTags.heading, color: '#f4f4f5', fontWeight: '600' },
  { tag: lezerTags.strong, color: '#fafafa', fontWeight: '700' },
  { tag: lezerTags.emphasis, color: '#d4d4d8', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#38bdf8', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#38bdf8' },
  { tag: lezerTags.monospace, color: '#a78bfa' },
  { tag: lezerTags.quote, color: '#a1a1aa', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#71717a' },
  { tag: lezerTags.meta, color: '#71717a' },
  { tag: lezerTags.keyword, color: '#c084fc' },
  { tag: lezerTags.string, color: '#6ee7b7' },
  { tag: lezerTags.comment, color: '#71717a', fontStyle: 'italic' }
])

const editorExtensions = [
  markdown(),
  editorTheme,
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
  const [newTag, setNewTag] = useState('')

  const notebookOptions = useMemo<PopoverSelectOption<string>[]>(
    () => [
      {
        value: '',
        label: 'No Notebook',
        icon: <BookOpen className="h-3.5 w-3.5 text-zinc-500" />
      },
      ...notebooks.map((nb) => ({
        value: nb.id,
        label: nb.name,
        icon: <BookOpen className="h-3.5 w-3.5 text-zinc-400" />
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

  async function handleTagSubmit(e: FormEvent) {
    e.preventDefault()
    if (!newTag.trim()) return
    await onAddTag(newTag)
    setNewTag('')
  }

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[#09090b]">
      {/* Top Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-800/60 px-4">
        <div className="flex items-center gap-2">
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
            <span className="inline-flex items-center gap-1 rounded-md border border-zinc-800/80 bg-zinc-900/60 px-2 py-0.5 text-[11px] text-zinc-400">
              {saveState === 'saving' ? (
                'Saving...'
              ) : (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  Saved
                </>
              )}
            </span>
          )}
        </div>

        {/* shadcn Tabs-Style Segmented Switcher */}
        <div className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900/80 p-0.5">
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
                    ? 'bg-zinc-800 text-zinc-50 shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Right Note Actions */}
        <div className="flex items-center gap-1">
          {note && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={onTogglePin}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
                className={cn(
                  note.isPinned && 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 hover:text-amber-300'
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
          {/* Document Header */}
          <div className="border-b border-zinc-800/60 px-8 pt-6 pb-4">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full bg-transparent text-2xl font-semibold tracking-tight text-zinc-50 placeholder:text-zinc-600 focus:outline-none"
            />

            {/* Metadata Controls: Custom Popover Selects + Tag Badges */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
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

              <div className="mx-1 h-4 w-px bg-zinc-800" />

              <div className="flex flex-wrap items-center gap-1.5">
                {note.tags.map((tag) => {
                  const color = getTagColor(tag.name)
                  return (
                    <Badge key={tag.id} className={cn('gap-1 px-2 py-1 text-[11px]', color.pill)}>
                      <span>#{tag.name}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveTag(tag.id)}
                        className="cursor-pointer opacity-70 hover:opacity-100"
                        title={`Remove #${tag.name}`}
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </Badge>
                  )
                })}

                <form onSubmit={handleTagSubmit} className="inline-flex items-center">
                  <div className="inline-flex h-6 items-center gap-1 rounded-md border border-dashed border-zinc-800 px-2 text-zinc-500 transition-colors focus-within:border-zinc-600 focus-within:text-zinc-200">
                    <Plus className="h-3 w-3" />
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="Add tag"
                      className="w-16 bg-transparent text-[11px] text-zinc-100 placeholder:text-zinc-500 focus:w-24 focus:outline-none"
                    />
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Editor / Split / Preview Canvas */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {(viewMode === 'editor' || viewMode === 'split') && (
              <div
                className={cn(
                  'min-h-0 min-w-0 flex-1 overflow-hidden',
                  viewMode === 'split' && 'border-r border-zinc-800/70'
                )}
              >
                <CodeMirror
                  value={draftBody}
                  height="100%"
                  className="h-full"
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
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-zinc-300">No note selected</p>
          <p className="mt-1 text-xs text-zinc-500">
            Pick a note from the list or create a new one.
          </p>
          <Button onClick={onCreateNote} className="mt-4">
            New Note
          </Button>
        </div>
      )}
    </main>
  )
}
