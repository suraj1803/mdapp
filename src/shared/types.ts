export const IPC_CHANNELS = {
  APP_INFO: 'app:get-info',
  PING: 'app:ping'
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

// Core domain types (implemented in Milestone 3)
export interface Notebook {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  noteCount?: number
}

export interface Tag {
  id: string
  name: string
  noteCount?: number
}

export interface Note {
  id: string
  notebookId: string | null
  title: string
  body: string
  isPinned: boolean
  tags: Tag[]
  createdAt: number
  updatedAt: number
}

export type ThemeMode = 'system' | 'dark' | 'light'

/**
 * The typed API surface exposed by the Preload script on `window.api`.
 * React (Renderer) can ONLY talk to Electron (Main) through these methods.
 */
export interface ElectronAPI {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<PingResult>
}
