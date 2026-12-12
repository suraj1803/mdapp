import {
  app,
  BrowserWindow,
  Menu,
  nativeTheme,
  net,
  protocol,
  shell
} from 'electron'
import { basename, join } from 'path'
import { pathToFileURL } from 'node:url'
import { IPC_CHANNELS, type ThemeMode, type ThemeState } from '../shared/types'
import { NotesDatabase } from './db'
import { isSafeExternalUrl, registerIpcHandlers } from './ipc'
import { loadWindowState, trackWindowState } from './windowState'

// Avoid Wayland/Intel GPU driver crashes (GBM SCANOUT / ENOMEM) on Linux.
// Must be called before app.whenReady().
if (process.platform === 'linux') {
  app.disableHardwareAcceleration()
}

// Register custom local asset protocol for pasted Markdown images (must run before app.whenReady).
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'quillmark-asset',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true
    }
  }
])

let db: NotesDatabase | null = null

function createMainWindow(): void {
  const windowStatePath = join(app.getPath('userData'), 'window-state.json')
  const windowState = loadWindowState(windowStatePath)

  const mainWindow = new BrowserWindow({
    x: windowState.x,
    y: windowState.y,
    width: windowState.width,
    height: windowState.height,
    minWidth: 420,
    minHeight: 360,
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
  trackWindowState(mainWindow, windowStatePath, windowState)

  // Security best practice: intercept target="_blank" / window.open() and route safe URLs to OS browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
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
  Menu.setApplicationMenu(null)
  nativeTheme.themeSource = 'dark'

  // Serve local images securely from userData/assets/ via quillmark-asset://local/<filename>
  const assetsDir = join(app.getPath('userData'), 'assets')
  protocol.handle('quillmark-asset', (request) => {
    try {
      const parsed = new URL(request.url)
      const rawName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''))
      const safeName = basename(rawName)
      if (!safeName || safeName !== rawName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
        return new Response('Invalid asset path', { status: 400 })
      }
      const filePath = join(assetsDir, safeName)
      return net.fetch(pathToFileURL(filePath).toString())
    } catch {
      return new Response('Asset not found', { status: 404 })
    }
  })

  const dbPath = join(app.getPath('userData'), 'notes.db')
  db = new NotesDatabase(dbPath)
  registerIpcHandlers(db)
  createMainWindow()

  // Push OS theme updates to all open renderer windows (Main -> Renderer IPC).
  nativeTheme.on('updated', () => {
    const state: ThemeState = {
      mode: nativeTheme.themeSource as ThemeMode,
      shouldUseDarkColors: nativeTheme.shouldUseDarkColors
    }
    for (const win of BrowserWindow.getAllWindows()) {
      win.webContents.send(IPC_CHANNELS.THEME_UPDATED, state)
    }
  })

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
