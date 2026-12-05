import { contextBridge, ipcRenderer } from 'electron'
import {
  IPC_CHANNELS,
  type CreateNoteInput,
  type ElectronAPI,
  type NoteFilter,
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
  deleteNote: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.NOTES_DELETE, id),

  listTags: () => ipcRenderer.invoke(IPC_CHANNELS.TAGS_LIST),
  addTagToNote: (noteId: string, tagName: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TAGS_ADD_TO_NOTE, noteId, tagName),
  removeTagFromNote: (noteId: string, tagId: string) =>
    ipcRenderer.invoke(IPC_CHANNELS.TAGS_REMOVE_FROM_NOTE, noteId, tagId)
}

contextBridge.exposeInMainWorld('api', api)
