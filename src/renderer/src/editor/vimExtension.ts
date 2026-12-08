import { type Extension } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { getCM, Vim, vim } from '@replit/codemirror-vim'

export type VimModeLabel =
  | 'NORMAL'
  | 'INSERT'
  | 'VISUAL'
  | 'V-LINE'
  | 'V-BLOCK'
  | 'REPLACE'

let vimConfigured = false

function ensureVimConfigured(): void {
  if (vimConfigured) return
  vimConfigured = true

  // Exit insert mode with `jj`
  Vim.map('jj', '<Esc>', 'insert')

  // Move across wrapped Markdown prose lines naturally with j / k
  Vim.map('j', 'gj', 'normal')
  Vim.map('k', 'gk', 'normal')
  Vim.map('j', 'gj', 'visual')
  Vim.map('k', 'gk', 'visual')

  // Recognize :w cleanly (notes auto-save automatically)
  Vim.defineEx('write', 'w', () => {
    // Auto-save already persists changes; no-op avoids "Not an editor command: w"
  })

  // Sync Vim yanks/deletes to the system clipboard (like `set clipboard=unnamedplus`),
  // while respecting the black-hole register (`"_`).
  const registerController = Vim.getRegisterController()
  const originalPushText = registerController.pushText.bind(registerController)
  registerController.pushText = (
    registerName,
    operator,
    text,
    linewise,
    blockwise
  ) => {
    originalPushText(registerName, operator, text, linewise, blockwise)
    if (registerName !== '_' && text) {
      void navigator.clipboard.writeText(text).catch(() => {
        // Ignore clipboard errors if window loses focus mid-operation
      })
    }
  }
}

/**
 * Returns true when CodeMirror is running in Vim Normal or Visual mode,
 * so Markdown Enter/Tab helpers yield control to Vim keybindings.
 */
export function isVimNonInsertMode(view: EditorView): boolean {
  const cm = getCM(view)
  const vimState = cm?.state?.vim
  if (!vimState) return false
  return !vimState.insertMode
}

function readVimMode(view: EditorView): VimModeLabel {
  const cm = getCM(view)
  const vimState = cm?.state?.vim
  if (!vimState) return 'NORMAL'
  if (vimState.insertMode) {
    return vimState.mode === 'replace' ? 'REPLACE' : 'INSERT'
  }
  if (vimState.visualMode) {
    if (vimState.visualBlock) return 'V-BLOCK'
    if (vimState.visualLine) return 'V-LINE'
    return 'VISUAL'
  }
  return 'NORMAL'
}

export function createVimExtension(
  onModeChange?: (mode: VimModeLabel) => void
): Extension {
  ensureVimConfigured()

  const extensions: Extension[] = [vim({ status: true })]

  if (onModeChange) {
    let lastMode: VimModeLabel | null = null
    extensions.push(
      EditorView.updateListener.of((update) => {
        const nextMode = readVimMode(update.view)
        if (nextMode !== lastMode) {
          lastMode = nextMode
          onModeChange(nextMode)
        }
      })
    )
  }

  return extensions
}
