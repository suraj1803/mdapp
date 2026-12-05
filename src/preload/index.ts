import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type ElectronAPI } from '../shared/types'

// Expose a narrow, typed API to the React renderer via contextBridge.
// Never expose raw `ipcRenderer` or Node.js modules directly to the renderer!
const api: ElectronAPI = {
  getAppInfo: () => ipcRenderer.invoke(IPC_CHANNELS.APP_INFO),
  ping: (message: string) => ipcRenderer.invoke(IPC_CHANNELS.PING, message)
}

contextBridge.exposeInMainWorld('api', api)
