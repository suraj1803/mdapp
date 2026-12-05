import { app, BrowserWindow, Menu } from 'electron'
import { join } from 'path'
import { NotesDatabase } from './db'
import { registerIpcHandlers } from './ipc'

// Avoid Wayland/Intel GPU driver crashes (GBM SCANOUT / ENOMEM) on Linux.
// Must be called before app.whenReady().
app.disableHardwareAcceleration()

let db: NotesDatabase | null = null

function createMainWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#0B0B0D', // Matches app surface so there's no white flash on startup
    autoHideMenuBar: true,
    title: 'QuillMark',
    webPreferences: {
      // Preload runs in an isolated context and exposes `window.api` via contextBridge.
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.setMenuBarVisibility(false)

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
  Menu.setApplicationMenu(null)
  const dbPath = join(app.getPath('userData'), 'notes.db')
  db = new NotesDatabase(dbPath)
  registerIpcHandlers(db)
  createMainWindow()

  // macOS convention: re-create a window when the dock icon is clicked and no windows are open.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('will-quit', () => {
  db?.close()
  db = null
})

// Quit when all windows are closed, except on macOS where apps stay active in the dock.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
