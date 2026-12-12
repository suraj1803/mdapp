import { contextBridge, ipcRenderer } from 'electron'
import {
  IPC_CHANNELS,
  type ConfirmDialogOptions,
  type CreateNoteInput,
  type ElectronAPI,
  type NoteFilter,
  type SaveImageInput,
  type ThemeMode,
  type ThemeState,
  type UpdateNoteInput
} from '../shared/types'

// Expose a narrow, typed API to the React renderer via contextBridge.
// Never expose raw `ipcRenderer` or Node.js modules directly to the renderer!
const api: ElectronAPI = {
  getAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.APP_INFO),
  ping: (message: string) => ipcRenderer.invoke(IPC_CHANNELS.PING, message),

  listNotebooks: () => ipcRenderer.invoke(IPC_CHANNELS.NOTEBOOKS_LIST),
  createNotebook: (name: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTEBOOKS_CREATE, name),
  renameNotebook: (id: string, name: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTEBOOKS_RENAME, id, name),
  deleteNotebook: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTEBOOKS_DELETE, id),

  listNotes: (filter?: NoteFilter) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTES_LIST, filter),
  getNote: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_GET, id),
  createNote: (input?: CreateNoteInput) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTES_CREATE, input),
  updateNote: (id: string, patch: UpdateNoteInput) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTES_UPDATE, id, patch),
  duplicateNote: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTES_DUPLICATE, id),
  trashNote: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_TRASH, id),
  restoreNote: (id: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.NOTES_RESTORE, id),
  deleteNote: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_DELETE, id),
  emptyTrash: () => ipcRenderer.invoke(IPC_CHANNELS.NOTES_EMPTY_TRASH),
  getCounts: () => ipcRenderer.invoke(IPC_CHANNELS.NOTES_COUNTS),

  showNoteContextMenu: (noteId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CONTEXT_MENU_NOTE, noteId),
  showNotebookContextMenu: (notebookId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.CONTEXT_MENU_NOTEBOOK, notebookId),

  listTags: () => ipcRenderer.invoke(IPC_CHANNELS.TAGS_LIST),
  addTagToNote: (noteId: string, tagName: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TAGS_ADD_TO_NOTE, noteId, tagName),
  removeTagFromNote: (noteId: string, tagId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TAGS_REMOVE_FROM_NOTE, noteId, tagId),

  importMarkdown: (notebookId?: string | null) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_IMPORT_MARKDOWN, notebookId),
  exportMarkdown: (noteId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.FILES_EXPORT_MARKDOWN, noteId),
  saveImage: (input: SaveImageInput) =>
    ipcRenderer.invoke(IPC_CHANNELS.ASSETS_SAVE_IMAGE, input),

  getTheme: () => ipcRenderer.invoke(IPC_CHANNELS.THEME_GET),
  setTheme: (mode: ThemeMode) => ipcRenderer.invoke(IPC_CHANNELS.THEME_SET, mode),
  onThemeUpdated: (callback: (state: ThemeState) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: ThemeState) => {
      callback(state)
    }
    ipcRenderer.on(IPC_CHANNELS.THEME_UPDATED, listener)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.THEME_UPDATED, listener)
    }
  },

  openExternal: (url: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_OPEN_EXTERNAL, url),
  confirmDialog: (options: ConfirmDialogOptions) =>
    ipcRenderer.invoke(IPC_CHANNELS.SYSTEM_CONFIRM, options)
}

contextBridge.exposeInMainWorld('api', api)
