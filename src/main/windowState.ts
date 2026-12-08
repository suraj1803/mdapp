import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { screen, type BrowserWindow } from 'electron'

export interface WindowState {
  x?: number
  y?: number
  width: number
  height: number
  isMaximized?: boolean
}

const DEFAULT_WIDTH = 1280
const DEFAULT_HEIGHT = 820
const MIN_WIDTH = 420
const MIN_HEIGHT = 360

function isVisibleOnAnyDisplay(bounds: {
  x: number
  y: number
  width: number
  height: number
}): boolean {
  const displays = screen.getAllDisplays()
  return displays.some(({ workArea }) => {
    const overlapX =
      Math.min(bounds.x + bounds.width, workArea.x + workArea.width) -
      Math.max(bounds.x, workArea.x)
    const overlapY =
      Math.min(bounds.y + bounds.height, workArea.y + workArea.height) -
      Math.max(bounds.y, workArea.y)
    return overlapX >= 100 && overlapY >= 80
  })
}

export function loadWindowState(statePath: string): WindowState {
  try {
    const raw = readFileSync(statePath, 'utf8')
    const parsed = JSON.parse(raw) as Partial<WindowState>

    const width =
      typeof parsed.width === 'number' && Number.isFinite(parsed.width)
        ? Math.max(MIN_WIDTH, Math.round(parsed.width))
        : DEFAULT_WIDTH
    const height =
      typeof parsed.height === 'number' && Number.isFinite(parsed.height)
        ? Math.max(MIN_HEIGHT, Math.round(parsed.height))
        : DEFAULT_HEIGHT

    const hasPos =
      typeof parsed.x === 'number' &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === 'number' &&
      Number.isFinite(parsed.y)

    const isMaximized = Boolean(parsed.isMaximized)

    if (hasPos) {
      const x = Math.round(parsed.x!)
      const y = Math.round(parsed.y!)
      if (isVisibleOnAnyDisplay({ x, y, width, height })) {
        return { x, y, width, height, isMaximized }
      }
    }

    return { width, height, isMaximized }
  } catch {
    return { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, isMaximized: false }
  }
}

export function trackWindowState(
  win: BrowserWindow,
  statePath: string,
  initialState: WindowState
): void {
  let state: WindowState = { ...initialState }
  let saveTimer: ReturnType<typeof setTimeout> | null = null

  const captureBounds = () => {
    if (win.isDestroyed()) return
    const isMaximized = win.isMaximized()
    if (!isMaximized && !win.isMinimized()) {
      const bounds = win.getBounds()
      state = {
        x: bounds.x,
        y: bounds.y,
        width: Math.max(MIN_WIDTH, bounds.width),
        height: Math.max(MIN_HEIGHT, bounds.height),
        isMaximized: false
      }
    } else {
      state = { ...state, isMaximized }
    }
  }

  const persistNow = () => {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    captureBounds()
    try {
      mkdirSync(dirname(statePath), { recursive: true })
      writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf8')
    } catch {
      // Ignore transient filesystem errors on quit
    }
  }

  const schedulePersist = () => {
    captureBounds()
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(persistNow, 250)
  }

  if (initialState.isMaximized) {
    win.maximize()
  }

  win.on('resize', schedulePersist)
  win.on('move', schedulePersist)
  win.on('maximize', schedulePersist)
  win.on('unmaximize', schedulePersist)
  win.on('close', persistNow)
}
