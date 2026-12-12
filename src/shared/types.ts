export const IPC_CHANNELS = {
  APP_INFO: 'app:get-info',
  PING: 'app:ping',

  NOTEBOOKS_LIST: 'notebooks:list',
  NOTEBOOKS_CREATE: 'notebooks:create',
  NOTEBOOKS_RENAME: 'notebooks:rename',
  NOTEBOOKS_DELETE: 'notebooks:delete',

  NOTES_LIST: 'notes:list',
  NOTES_GET: 'notes:get',
  NOTES_CREATE: 'notes:create',
  NOTES_UPDATE: 'notes:update',
  NOTES_DUPLICATE: 'notes:duplicate',
  NOTES_TRASH: 'notes:trash',
  NOTES_RESTORE: 'notes:restore',
  NOTES_DELETE: 'notes:delete',
  NOTES_EMPTY_TRASH: 'notes:empty-trash',
  NOTES_COUNTS: 'notes:counts',

  CONTEXT_MENU_NOTE: 'context-menu:note',
  CONTEXT_MENU_NOTEBOOK: 'context-menu:notebook',

  TAGS_LIST: 'tags:list',
  TAGS_ADD_TO_NOTE: 'tags:add-to-note',
  TAGS_REMOVE_FROM_NOTE: 'tags:remove-from-note',

  FILES_IMPORT_MARKDOWN: 'files:import-markdown',
  FILES_EXPORT_MARKDOWN: 'files:export-markdown',
  ASSETS_SAVE_IMAGE: 'assets:save-image',

  THEME_GET: 'theme:get',
  THEME_SET: 'theme:set',
  THEME_UPDATED: 'theme:updated',

  SYSTEM_OPEN_EXTERNAL: 'system:open-external',
  SYSTEM_CONFIRM: 'system:confirm'
} as const

export interface AppInfo {
  name: string
  version: string
  electronVersion: string
  nodeVersion: string
  chromeVersion: string
  platform: NodeJS.Platform
  userDataPath: string
}

export interface PingResult {
  reply: string
  timestamp: number
}

export interface Notebook {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  noteCount: number
}

export interface Tag {
  id: string
  name: string
  noteCount: number
}

export type NoteStatus = 'none' | 'active' | 'on_hold' | 'completed' | 'dropped'

export interface Note {
  id: string
  notebookId: string | null
  title: string
  body: string
  status: NoteStatus
  isPinned: boolean
  deletedAt: number | null
  tags: Tag[]
  createdAt: number
  updatedAt: number
}

export interface NoteFilter {
  notebookId?: string | null
  tagId?: string | null
  status?: NoteStatus | null
  pinnedOnly?: boolean
  trashedOnly?: boolean
  search?: string
}

export interface CreateNoteInput {
  notebookId?: string | null
  title?: string
  body?: string
  status?: NoteStatus
}

export interface UpdateNoteInput {
  notebookId?: string | null
  title?: string
  body?: string
  status?: NoteStatus
  isPinned?: boolean
}

export type ThemeMode = 'system' | 'dark' | 'light'

export interface ThemeState {
  mode: ThemeMode
  shouldUseDarkColors: boolean
}

export interface ExportResult {
  canceled: boolean
  filePath?: string
}

export interface SaveImageInput {
  data: Uint8Array
  mimeType: string
  name?: string
}

export interface SavedImageResult {
  url: string
  filename: string
}

export interface NoteCounts {
  total: number
  pinned: number
  trashed: number
  status: Record<NoteStatus, number>
}

export interface ConfirmDialogOptions {
  title: string
  message: string
  detail?: string
  confirmLabel?: string
}

export type NoteContextAction =
  | 'pin'
  | 'duplicate'
  | 'export'
  | 'trash'
  | 'restore'
  | 'delete-permanent'
  | null

export type NotebookContextAction = 'rename' | 'delete' | null

/**
 * The typed API surface exposed by the Preload script on `window.api`.
 * React (Renderer) can ONLY talk to Electron (Main) through these methods.
 */
export interface ElectronAPI {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<PingResult>

  listNotebooks: () => Promise<Notebook[]>
  createNotebook: (name: string) => Promise<Notebook>
  renameNotebook: (id: string, name: string) => Promise<Notebook>
  deleteNotebook: (id: string) => Promise<void>

  listNotes: (filter?: NoteFilter) => Promise<Note[]>
  getNote: (id: string) => Promise<Note | null>
  createNote: (input?: CreateNoteInput) => Promise<Note>
  updateNote: (id: string, patch: UpdateNoteInput) => Promise<Note>
  duplicateNote: (id: string) => Promise<Note>
  trashNote: (id: string) => Promise<void>
  restoreNote: (id: string) => Promise<Note>
  deleteNote: (id: string) => Promise<void>
  emptyTrash: () => Promise<void>
  getCounts: () => Promise<NoteCounts>

  showNoteContextMenu: (noteId: string) => Promise<NoteContextAction>
  showNotebookContextMenu: (notebookId: string) => Promise<NotebookContextAction>

  listTags: () => Promise<Tag[]>
  addTagToNote: (noteId: string, tagName: string) => Promise<Note>
  removeTagFromNote: (noteId: string, tagId: string) => Promise<Note>

  importMarkdown: (notebookId?: string | null) => Promise<Note[]>
  exportMarkdown: (noteId: string) => Promise<ExportResult>
  saveImage: (input: SaveImageInput) => Promise<SavedImageResult>

  getTheme: () => Promise<ThemeState>
  setTheme: (mode: ThemeMode) => Promise<ThemeState>
  onThemeUpdated: (callback: (state: ThemeState) => void) => () => void

  openExternal: (url: string) => Promise<void>
  confirmDialog: (options: ConfirmDialogOptions) => Promise<boolean>
}
