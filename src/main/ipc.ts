import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeTheme,
  shell,
  type MenuItemConstructorOptions
} from 'electron'
import {
  IPC_CHANNELS,
  type AppInfo,
  type ConfirmDialogOptions,
  type CreateNoteInput,
  type ExportResult,
  type Note,
  type NotebookContextAction,
  type NoteContextAction,
  type NoteFilter,
  type PingResult,
  type SavedImageResult,
  type SaveImageInput,
  type ThemeMode,
  type ThemeState,
  type UpdateNoteInput
} from '../shared/types'
import type { NotesDatabase } from './db'

function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 80)
  return cleaned || 'untitled-note'
}

function getThemeState(): ThemeState {
  return {
    mode: nativeTheme.themeSource as ThemeMode,
    shouldUseDarkColors: nativeTheme.shouldUseDarkColors
  }
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function registerIpcHandlers(db: NotesDatabase): void {
  // App & diagnostics
  ipcMain.handle(IPC_CHANNELS.APP_INFO, (): AppInfo => {
    return {
      name: app.getName(),
      version: app.getVersion(),
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node,
      chromeVersion: process.versions.chrome,
      platform: process.platform,
      userDataPath: app.getPath('userData')
    }
  })

  ipcMain.handle(IPC_CHANNELS.PING, (_event, message: string): PingResult => {
    return {
      reply: `Main received: "${message}"`,
      timestamp: Date.now()
    }
  })

  // Notebooks
  ipcMain.handle(IPC_CHANNELS.NOTEBOOKS_LIST, () => db.listNotebooks())
  ipcMain.handle(IPC_CHANNELS.NOTEBOOKS_CREATE, (_event, name: string) =>
    db.createNotebook(name)
  )
  ipcMain.handle(IPC_CHANNELS.NOTEBOOKS_RENAME, (_event, id: string, name: string) =>
    db.renameNotebook(id, name)
  )
  ipcMain.handle(IPC_CHANNELS.NOTEBOOKS_DELETE, (_event, id: string) =>
    db.deleteNotebook(id)
  )

  // Notes
  ipcMain.handle(IPC_CHANNELS.NOTES_LIST, (_event, filter?: NoteFilter) =>
    db.listNotes(filter)
  )
  ipcMain.handle(IPC_CHANNELS.NOTES_GET, (_event, id: string) => db.getNote(id))
  ipcMain.handle(IPC_CHANNELS.NOTES_CREATE, (_event, input?: CreateNoteInput) =>
    db.createNote(input)
  )
  ipcMain.handle(
    IPC_CHANNELS.NOTES_UPDATE,
    (_event, id: string, patch: UpdateNoteInput) => db.updateNote(id, patch)
  )
  ipcMain.handle(IPC_CHANNELS.NOTES_DUPLICATE, (_event, id: string) =>
    db.duplicateNote(id)
  )
  ipcMain.handle(IPC_CHANNELS.NOTES_TRASH, (_event, id: string) =>
    db.trashNote(id)
  )
  ipcMain.handle(IPC_CHANNELS.NOTES_RESTORE, (_event, id: string) =>
    db.restoreNote(id)
  )
  ipcMain.handle(IPC_CHANNELS.NOTES_DELETE, (_event, id: string) =>
    db.deleteNote(id)
  )
  ipcMain.handle(IPC_CHANNELS.NOTES_EMPTY_TRASH, () => db.emptyTrash())
  ipcMain.handle(IPC_CHANNELS.NOTES_COUNTS, () => db.getCounts())

  // Tags
  ipcMain.handle(IPC_CHANNELS.TAGS_LIST, () => db.listTags())
  ipcMain.handle(
    IPC_CHANNELS.TAGS_ADD_TO_NOTE,
    (_event, noteId: string, tagName: string) => db.addTagToNote(noteId, tagName)
  )
  ipcMain.handle(
    IPC_CHANNELS.TAGS_REMOVE_FROM_NOTE,
    (_event, noteId: string, tagId: string) => db.removeTagFromNote(noteId, tagId)
  )

  // Native OS File Dialogs (Import / Export Markdown)
  ipcMain.handle(
    IPC_CHANNELS.FILES_IMPORT_MARKDOWN,
    async (event, notebookId?: string | null): Promise<Note[]> => {
      const win = BrowserWindow.fromWebContents(event.sender)
      const result = win
        ? await dialog.showOpenDialog(win, {
            title: 'Import Markdown Files',
            properties: ['openFile', 'multiSelections'],
            filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'txt'] }]
          })
        : await dialog.showOpenDialog({
            title: 'Import Markdown Files',
            properties: ['openFile', 'multiSelections'],
            filters: [{ name: 'Markdown', extensions: ['md', 'markdown', 'txt'] }]
          })

      if (result.canceled || result.filePaths.length === 0) {
        return []
      }

      const imported: Note[] = []
      for (const filePath of result.filePaths) {
        const body = await readFile(filePath, 'utf8')
        const headingMatch = body.match(/^#\s+(.+)$/m)
        const fallbackTitle = basename(filePath, extname(filePath))
        const title = headingMatch?.[1]?.trim() || fallbackTitle || 'Imported Note'

        const created = db.createNote({
          notebookId: notebookId ?? null,
          title,
          body
        })
        imported.push(created)
      }

      return imported
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.FILES_EXPORT_MARKDOWN,
    async (event, noteId: string): Promise<ExportResult> => {
      const note = db.getNote(noteId)
      if (!note) {
        throw new Error(`Note not found: ${noteId}`)
      }

      const win = BrowserWindow.fromWebContents(event.sender)
      const defaultPath = `${sanitizeFilename(note.title)}.md`
      const result = win
        ? await dialog.showSaveDialog(win, {
            title: 'Export Note as Markdown',
            defaultPath,
            filters: [{ name: 'Markdown', extensions: ['md'] }]
          })
        : await dialog.showSaveDialog({
            title: 'Export Note as Markdown',
            defaultPath,
            filters: [{ name: 'Markdown', extensions: ['md'] }]
          })

      if (result.canceled || !result.filePath) {
        return { canceled: true }
      }

      await writeFile(result.filePath, note.body, 'utf8')
      return { canceled: false, filePath: result.filePath }
    }
  )

  // Save pasted/dropped clipboard images to userData/assets/
  const MIME_TO_EXT: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
    'image/avif': 'avif'
  }

  ipcMain.handle(
    IPC_CHANNELS.ASSETS_SAVE_IMAGE,
    async (_event, input: SaveImageInput): Promise<SavedImageResult> => {
      const ext = MIME_TO_EXT[input.mimeType.toLowerCase()]
      if (!ext) {
        throw new Error(`Unsupported image type: ${input.mimeType}`)
      }
      if (!input.data || input.data.byteLength === 0) {
        throw new Error('Empty image buffer')
      }

      const assetsDir = join(app.getPath('userData'), 'assets')
      await mkdir(assetsDir, { recursive: true })

      const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
      const filePath = join(assetsDir, filename)
      await writeFile(filePath, Buffer.from(input.data))

      return {
        url: `quillmark-asset://local/${filename}`,
        filename
      }
    }
  )

  // Native OS Theme
  ipcMain.handle(IPC_CHANNELS.THEME_GET, (): ThemeState => getThemeState())

  ipcMain.handle(
    IPC_CHANNELS.THEME_SET,
    (_event, mode: ThemeMode): ThemeState => {
      nativeTheme.themeSource = mode
      const state = getThemeState()
      for (const win of BrowserWindow.getAllWindows()) {
        win.webContents.send(IPC_CHANNELS.THEME_UPDATED, state)
      }
      return state
    }
  )

  // Safe External Links (only http/https allowed)
  ipcMain.handle(
    IPC_CHANNELS.SYSTEM_OPEN_EXTERNAL,
    async (_event, rawUrl: string): Promise<void> => {
      if (isSafeExternalUrl(rawUrl)) {
        await shell.openExternal(rawUrl)
      }
    }
  )

  // Native OS Confirmation Dialog for destructive actions
  ipcMain.handle(
    IPC_CHANNELS.SYSTEM_CONFIRM,
    async (event, options: ConfirmDialogOptions): Promise<boolean> => {
      const win = BrowserWindow.fromWebContents(event.sender)
      const dialogOptions = {
        type: 'warning' as const,
        buttons: ['Cancel', options.confirmLabel ?? 'Confirm'],
        defaultId: 0,
        cancelId: 0,
        title: options.title,
        message: options.message,
        detail: options.detail
      }
      const result = win
        ? await dialog.showMessageBox(win, dialogOptions)
        : await dialog.showMessageBox(dialogOptions)
      return result.response === 1
    }
  )

  // Native OS Right-Click Context Menus
  ipcMain.handle(
    IPC_CHANNELS.CONTEXT_MENU_NOTE,
    (event, noteId: string): Promise<NoteContextAction> => {
      const note = db.getNote(noteId)
      const win = BrowserWindow.fromWebContents(event.sender)
      if (!note || !win) return Promise.resolve(null)

      return new Promise((resolve) => {
        let chosen: NoteContextAction = null
        const template: MenuItemConstructorOptions[] = note.deletedAt
          ? [
              {
                label: 'Restore Note',
                click: () => {
                  chosen = 'restore'
                }
              },
              { type: 'separator' },
              {
                label: 'Delete Forever',
                click: () => {
                  chosen = 'delete-permanent'
                }
              }
            ]
          : [
              {
                label: note.isPinned ? 'Unpin Note' : 'Pin Note',
                click: () => {
                  chosen = 'pin'
                }
              },
              {
                label: 'Duplicate Note',
                click: () => {
                  chosen = 'duplicate'
                }
              },
              {
                label: 'Export as Markdown…',
                click: () => {
                  chosen = 'export'
                }
              },
              { type: 'separator' },
              {
                label: 'Move to Trash',
                click: () => {
                  chosen = 'trash'
                }
              }
            ]

        const menu = Menu.buildFromTemplate(template)
        menu.popup({
          window: win,
          callback: () => resolve(chosen)
        })
      })
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.CONTEXT_MENU_NOTEBOOK,
    (event, _notebookId: string): Promise<NotebookContextAction> => {
      const win = BrowserWindow.fromWebContents(event.sender)
      if (!win) return Promise.resolve(null)

      return new Promise((resolve) => {
        let chosen: NotebookContextAction = null
        const menu = Menu.buildFromTemplate([
          {
            label: 'Rename Notebook',
            click: () => {
              chosen = 'rename'
            }
          },
          { type: 'separator' },
          {
            label: 'Delete Notebook',
            click: () => {
              chosen = 'delete'
            }
          }
        ])
        menu.popup({
          window: win,
          callback: () => resolve(chosen)
        })
      })
    }
  )
}
