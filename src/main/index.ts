import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { IPC_CHANNELS, type AppInfo, type PingResult } from '../shared/types'

// Avoid Wayland/Intel GPU driver crashes (GBM SCANOUT / ENOMEM) on Linux.
// Must be called before app.whenReady().
app.disableHardwareAcceleration()

function registerIpcHandlers(): void {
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
}

function createMainWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#09090b', // Matches bg-zinc-950 so there's no white flash on startup
    title: 'mdapp',
    webPreferences: {
      // Preload runs in an isolated context and exposes `window.api` via contextBridge.
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // In dev mode, electron-vite sets ELECTRON_RENDERER_URL to the Vite dev server (with HMR).
  // In production, load the built HTML file from out/renderer/.
  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// Electron has finished initializing and is ready to create browser windows.
app.whenReady().then(() => {
  registerIpcHandlers()
  createMainWindow()

  // macOS convention: re-create a window when the dock icon is clicked and no windows are open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

// Quit when all windows are closed, except on macOS where apps stay active in the dock.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
