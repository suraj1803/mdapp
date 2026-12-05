import { useState, type FormEvent } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as lezerTags } from '@lezer/highlight'
import {
  Briefcase,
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
  Trash2,
  X,
  XCircle
} from 'lucide-react'
import type { Note, Notebook, NoteStatus } from '../../../shared/types'
import { getTagColor, STATUS_ITEMS } from '../utils/colors'
import { MarkdownPreview } from './MarkdownPreview'

export type EditorViewMode = 'editor' | 'split' | 'preview'

const editorTheme = EditorView.theme(
  {
    '&': {
      height: '100%',
      backgroundColor: '#0e0f12',
      color: '#dcdfe6',
      fontSize: '14.5px'
    },
    '.cm-scroller': {
      fontFamily:
        "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace",
      lineHeight: '1.7',
      paddingTop: '14px',
      paddingBottom: '48px'
    },
    '.cm-content': {
      caretColor: '#e2e8f0',
      paddingLeft: '8px',
      paddingRight: '16px'
    },
    '.cm-gutters': {
      backgroundColor: '#0e0f12',
      color: '#4c5261',
      borderRight: '1px solid rgba(255, 255, 255, 0.06)',
      minWidth: '40px',
      userSelect: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: '#8c94a6'
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(255, 255, 255, 0.055)'
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(79, 116, 168, 0.35) !important'
    },
    '.cm-cursor': {
      borderLeftColor: '#e2e8f0'
    }
  },
  { dark: true }
)

const markdownHighlightStyle = HighlightStyle.define([
  { tag: lezerTags.heading1, color: '#e879a9', fontWeight: '700', fontSize: '1.35em' },
  { tag: lezerTags.heading2, color: '#e879a9', fontWeight: '700', fontSize: '1.2em' },
  { tag: lezerTags.heading3, color: '#e879a9', fontWeight: '600', fontSize: '1.08em' },
  { tag: lezerTags.heading, color: '#e879a9', fontWeight: '600' },
  { tag: lezerTags.strong, color: '#f3f4f6', fontWeight: '700' },
  { tag: lezerTags.emphasis, color: '#d1d5db', fontStyle: 'italic' },
  { tag: lezerTags.link, color: '#6aa1f8', textDecoration: 'underline' },
  { tag: lezerTags.url, color: '#6aa1f8' },
  { tag: lezerTags.monospace, color: '#93c5fd' },
  { tag: lezerTags.quote, color: '#8b92a3', fontStyle: 'italic' },
  { tag: lezerTags.list, color: '#7c8599' },
  { tag: lezerTags.meta, color: '#636b7d' },
  { tag: lezerTags.keyword, color: '#c084fc' },
  { tag: lezerTags.string, color: '#86efac' },
  { tag: lezerTags.comment, color: '#6b7280', fontStyle: 'italic' }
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
      return <PlayCircle className={`${className} text-[#d4d8e0]`} />
    case 'on_hold':
      return <PauseCircle className={`${className} text-[#d4d8e0]`} />
    case 'completed':
      return <CheckCircle2 className={`${className} text-[#d4d8e0]`} />
    case 'dropped':
      return <XCircle className={`${className} text-[#d4d8e0]`} />
    default:
      return <Circle className={`${className} text-[#6b7280]`} />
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

  async function handleTagSubmit(e: FormEvent) {
    e.preventDefault()
    if (!newTag.trim()) return
    await onAddTag(newTag)
    setNewTag('')
  }

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[#0e0f12]">
      {/* Column Top Toolbar */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.06] px-3.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleZenMode}
            title={zenMode ? 'Exit focus mode' : 'Expand editor'}
            className="rounded p-1.5 text-[#7c8394] transition hover:bg-white/[0.06] hover:text-white"
          >
            {zenMode ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          {note && (
            <span className="ml-1 text-[11px] text-[#5e6575]">
              {saveState === 'saving' ? (
                'Saving...'
              ) : saveState === 'saved' ? (
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3 w-3 text-[#6aa1f8]" /> Saved
                </span>
              ) : null}
            </span>
          )}
        </div>

        {/* Center Segmented Mode Switcher: Edit | Split | Preview */}
        <div className="inline-flex items-center overflow-hidden rounded-md border border-white/[0.1] bg-[#14161b]">
          <button
            type="button"
            onClick={() => onChangeViewMode('editor')}
            title="Editor only"
            className={`px-3 py-1.5 transition ${
              viewMode === 'editor'
                ? 'bg-[#3b4b64] text-white'
                : 'text-[#8b92a3] hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('split')}
            title="Split view"
            className={`border-x border-white/[0.1] px-3 py-1.5 transition ${
              viewMode === 'split'
                ? 'bg-[#3b4b64] text-white'
                : 'text-[#8b92a3] hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('preview')}
            title="Preview only"
            className={`px-3 py-1.5 transition ${
              viewMode === 'preview'
                ? 'bg-[#3b4b64] text-white'
                : 'text-[#8b92a3] hover:bg-white/[0.05] hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1">
          {note && (
            <>
              <button
                type="button"
                onClick={onTogglePin}
                title={note.isPinned ? 'Unpin note' : 'Pin note'}
                className={`rounded p-1.5 transition ${
                  note.isPinned
                    ? 'bg-[#3b4b64]/70 text-[#9ec2f5]'
                    : 'text-[#7c8394] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Pin className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onDeleteNote}
                title="Delete note"
                className="rounded p-1.5 text-[#7c8394] transition hover:bg-red-500/15 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {note ? (
        <>
          {/* Title + Compact Metadata Row */}
          <div className="border-b border-white/[0.06] px-6 pt-4 pb-3">
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="Untitled Note"
              className="w-full bg-transparent text-[22px] font-medium tracking-tight text-[#eceef2] placeholder:text-[#4c5261] focus:outline-none"
            />

            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#9ca3b5]">
              {/* Notebook selector */}
              <label className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-white">
                <Briefcase className="h-3.5 w-3.5 text-[#9ca3b5]" />
                <select
                  value={note.notebookId ?? ''}
                  onChange={(e) => onChangeNotebook(e.target.value || null)}
                  className="cursor-pointer bg-transparent text-xs font-medium text-[#d4d8e0] focus:outline-none"
                >
                  <option value="" className="bg-[#16181e] text-[#9ca3b5]">
                    No Notebook
                  </option>
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id} className="bg-[#16181e] text-white">
                      {nb.name}
                    </option>
                  ))}
                </select>
              </label>

              {/* Status selector */}
              <label className="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-white">
                <StatusIcon status={note.status} className="h-3.5 w-3.5" />
                <select
                  value={note.status}
                  onChange={(e) => onChangeStatus(e.target.value as NoteStatus)}
                  className="cursor-pointer bg-transparent text-xs font-medium text-[#d4d8e0] focus:outline-none"
                >
                  <option value="none" className="bg-[#16181e] text-[#9ca3b5]">
                    No Status
                  </option>
                  {STATUS_ITEMS.map((item) => (
                    <option key={item.value} value={item.value} className="bg-[#16181e] text-white">
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              {/* Colored Tag Pills + Inline Add Tags */}
              <div className="flex flex-wrap items-center gap-1.5">
                {note.tags.map((tag) => {
                  const color = getTagColor(tag.name)
                  return (
                    <span
                      key={tag.id}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${color.pill}`}
                    >
                      {tag.name}
                      <button
                        type="button"
                        onClick={() => onRemoveTag(tag.id)}
                        className="opacity-70 hover:opacity-100"
                        title={`Remove ${tag.name}`}
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  )
                })}

                <form onSubmit={handleTagSubmit} className="inline-flex items-center">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="Add Tags"
                    className="w-20 bg-transparent text-xs text-[#d4d8e0] placeholder:text-[#5c6374] focus:w-28 focus:outline-none"
                  />
                </form>
              </div>
            </div>
          </div>

          {/* Editor / Split / Preview Canvas */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {(viewMode === 'editor' || viewMode === 'split') && (
              <div
                className={`min-h-0 min-w-0 flex-1 overflow-hidden ${
                  viewMode === 'split' ? 'border-r border-white/[0.06]' : ''
                }`}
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
              <div className="min-h-0 min-w-0 flex-1 overflow-hidden bg-[#0e0f12]">
                <MarkdownPreview content={draftBody} />
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm text-[#7c8394]">No note selected</p>
          <button
            type="button"
            onClick={onCreateNote}
            className="mt-3 rounded-md bg-[#3b4b64] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#495c7a]"
          >
            Create Note
          </button>
        </div>
      )}
    </main>
  )
}
