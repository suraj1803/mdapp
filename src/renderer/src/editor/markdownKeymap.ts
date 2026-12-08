import { indentLess, indentMore } from '@codemirror/commands'
import { indentUnit } from '@codemirror/language'
import { openSearchPanel, search, searchKeymap } from '@codemirror/search'
import { EditorSelection, Prec, type Extension } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { isVimNonInsertMode } from './vimExtension'

/**
 * Wraps or unwraps the current selection(s) with a Markdown inline marker
 * (e.g. `**` for bold, `*` for italic, `` ` `` for inline code, `~~` for strike).
 */
function toggleWrap(marker: string): (view: EditorView) => boolean {
  return (view) => {
    const mLen = marker.length
    const changes = view.state.changeByRange((range) => {
      const doc = view.state.doc
      const selected = doc.sliceString(range.from, range.to)

      // Case 1: Selected text itself starts and ends with the marker
      if (
        selected.length >= mLen * 2 &&
        selected.startsWith(marker) &&
        selected.endsWith(marker)
      ) {
        const inner = selected.slice(mLen, -mLen)
        return {
          changes: { from: range.from, to: range.to, insert: inner },
          range: EditorSelection.range(range.from, range.from + inner.length)
        }
      }

      // Case 2: Marker sits immediately outside the selection
      const before =
        range.from >= mLen ? doc.sliceString(range.from - mLen, range.from) : ''
      const after =
        range.to + mLen <= doc.length
          ? doc.sliceString(range.to, range.to + mLen)
          : ''

      if (before === marker && after === marker) {
        return {
          changes: [
            { from: range.from - mLen, to: range.from, insert: '' },
            { from: range.to, to: range.to + mLen, insert: '' }
          ],
          range: EditorSelection.range(range.from - mLen, range.to - mLen)
        }
      }

      // Case 3: Wrap selection (or insert empty pair with cursor centered)
      const insert = `${marker}${selected}${marker}`
      return {
        changes: { from: range.from, to: range.to, insert },
        range: EditorSelection.range(
          range.from + mLen,
          range.from + mLen + selected.length
        )
      }
    })

    view.dispatch(changes, { scrollIntoView: true })
    return true
  }
}

/**
 * Smart Enter handler for Markdown lists:
 * - Continues `- [ ] ` / `- [x] ` as unchecked `- [ ] `
 * - Continues `- ` / `* ` / `+ ` bullet lists
 * - Continues `1. ` ordered lists with incremented number
 * - Exits the list cleanly if Enter is pressed on an empty list item
 */
function handleMarkdownEnter(view: EditorView): boolean {
  if (isVimNonInsertMode(view)) return false
  const { state } = view
  if (state.selection.ranges.length !== 1) return false
  const range = state.selection.main
  if (!range.empty) return false

  const line = state.doc.lineAt(range.from)
  // Only trigger smart continuation when cursor is at the end of the line
  if (range.from !== line.to) return false

  const text = line.text

  // Task list: "- [ ] item" or "- [x] item"
  const taskMatch = text.match(/^(\s*)([-*+])\s+\[[ xX]\]\s(.*)$/)
  if (taskMatch) {
    const [, indent, bullet, content] = taskMatch
    if (!content.trim()) {
      view.dispatch({
        changes: { from: line.from, to: line.to, insert: '' },
        selection: EditorSelection.cursor(line.from)
      })
      return true
    }
    const next = `\n${indent}${bullet} [ ] `
    view.dispatch({
      changes: { from: range.from, to: range.to, insert: next },
      selection: EditorSelection.cursor(range.from + next.length),
      scrollIntoView: true
    })
    return true
  }

  // Unordered list: "- item", "* item", "+ item"
  const bulletMatch = text.match(/^(\s*)([-*+])\s(.*)$/)
  if (bulletMatch) {
    const [, indent, bullet, content] = bulletMatch
    if (!content.trim()) {
      view.dispatch({
        changes: { from: line.from, to: line.to, insert: '' },
        selection: EditorSelection.cursor(line.from)
      })
      return true
    }
    const next = `\n${indent}${bullet} `
    view.dispatch({
      changes: { from: range.from, to: range.to, insert: next },
      selection: EditorSelection.cursor(range.from + next.length),
      scrollIntoView: true
    })
    return true
  }

  // Ordered list: "1. item"
  const orderedMatch = text.match(/^(\s*)(\d+)\.\s(.*)$/)
  if (orderedMatch) {
    const [, indent, numStr, content] = orderedMatch
    if (!content.trim()) {
      view.dispatch({
        changes: { from: line.from, to: line.to, insert: '' },
        selection: EditorSelection.cursor(line.from)
      })
      return true
    }
    const next = `\n${indent}${Number(numStr) + 1}. `
    view.dispatch({
      changes: { from: range.from, to: range.to, insert: next },
      selection: EditorSelection.cursor(range.from + next.length),
      scrollIntoView: true
    })
    return true
  }

  return false
}

// Intercept QuillMark's Ctrl/Cmd formatting & search shortcuts BEFORE Vim's
// Normal-mode handler swallows <C-f>, <C-h>, <C-b>, <C-i>, etc.
const priorityEditorShortcuts = Prec.highest(
  EditorView.domEventHandlers({
    keydown(e, view) {
      const mod = e.metaKey || e.ctrlKey
      if (!mod || e.altKey) return false

      const key = e.key.toLowerCase()

      if ((key === 'f' || key === 'h') && !e.shiftKey) {
        e.preventDefault()
        openSearchPanel(view)
        return true
      }
      if (key === 'b' && !e.shiftKey) {
        e.preventDefault()
        toggleWrap('**')(view)
        return true
      }
      if (key === 'i' && !e.shiftKey) {
        e.preventDefault()
        toggleWrap('*')(view)
        return true
      }
      if ((key === 'k' && e.shiftKey) || (e.key === '`' && !e.shiftKey)) {
        e.preventDefault()
        toggleWrap('`')(view)
        return true
      }
      if (key === 'x' && e.shiftKey) {
        e.preventDefault()
        toggleWrap('~~')(view)
        return true
      }

      return false
    }
  })
)

export const markdownFormattingExtensions: Extension[] = [
  indentUnit.of('  '),
  search({ top: true }),
  priorityEditorShortcuts,
  keymap.of(searchKeymap),
  Prec.high(
    keymap.of([
      {
        key: 'Tab',
        run: (view) => (isVimNonInsertMode(view) ? false : indentMore(view))
      },
      {
        key: 'Shift-Tab',
        run: (view) => (isVimNonInsertMode(view) ? false : indentLess(view))
      },
      { key: 'Enter', run: handleMarkdownEnter }
    ])
  )
]
