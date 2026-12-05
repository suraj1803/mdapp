import { app, ipcMain } from 'electron'
import {
  IPC_CHANNELS,
  type AppInfo,
  type CreateNoteInput,
  type NoteFilter,
  type PingResult,
  type UpdateNoteInput
} from '../shared/types'
import type { NotesDatabase } from './db'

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
  ipcMain.handle(IPC_CHANNELS.NOTES_DELETE, (_event, id: string) =>
    db.deleteNote(id)
  )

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
}
