import { useEffect, useState } from 'react'
import type { AppInfo, PingResult } from '../../shared/types'

export default function App() {
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  const [pingResult, setPingResult] = useState<(PingResult & { ms: number }) | null>(null)
  const [pingCount, setPingCount] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.api
      .getAppInfo()
      .then(setAppInfo)
      .catch((err: unknown) => setError(String(err)))
  }, [])

  async function handlePing() {
    const next = pingCount + 1
    setPingCount(next)
    const start = performance.now()
    const res = await window.api.ping(`hello #${next} from React`)
    const ms = Math.round((performance.now() - start) * 100) / 100
    setPingResult({ ...res, ms })
  }

  const nodeIsolated = typeof (window as unknown as { require?: unknown }).require === 'undefined'

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 p-8 text-zinc-100">
      <div className="w-full max-w-xl rounded-xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-xl">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Milestone 2 · Preload Bridge &amp; IPC
            </span>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-300">
            {nodeIsolated ? 'nodeIntegration: false ✓' : 'WARNING: Node exposed'}
          </span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Main ↔ Renderer IPC Connected
        </h1>
        <p className="mt-1.5 text-sm text-zinc-400">
          React called <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">window.api.getAppInfo()</code>{' '}
          through <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">contextBridge</code> →{' '}
          <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">ipcMain.handle</code>.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {appInfo && (
          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-4 text-xs">
            <div>
              <dt className="text-zinc-500">Electron</dt>
              <dd className="mt-0.5 font-mono text-zinc-200">v{appInfo.electronVersion}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Node (Main Process)</dt>
              <dd className="mt-0.5 font-mono text-zinc-200">v{appInfo.nodeVersion}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Chromium (Renderer)</dt>
              <dd className="mt-0.5 font-mono text-zinc-200">v{appInfo.chromeVersion}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Platform</dt>
              <dd className="mt-0.5 font-mono text-zinc-200">{appInfo.platform}</dd>
            </div>
            <div className="col-span-2 border-t border-zinc-800/80 pt-2.5">
              <dt className="text-zinc-500">app.getPath(&apos;userData&apos;) — SQLite goes here in Milestone 3</dt>
              <dd className="mt-0.5 truncate font-mono text-indigo-300">{appInfo.userDataPath}</dd>
            </div>
          </dl>
        )}

        <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-3">
          <div className="min-w-0 text-xs">
            {pingResult ? (
              <>
                <div className="truncate font-mono text-zinc-200">{pingResult.reply}</div>
                <div className="mt-0.5 text-zinc-500">Round-trip: {pingResult.ms} ms</div>
              </>
            ) : (
              <span className="text-zinc-400">Click to test an IPC invoke round-trip</span>
            )}
          </div>
          <button
            type="button"
            onClick={handlePing}
            className="shrink-0 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-500 active:scale-95"
          >
            Ping Main
          </button>
        </div>
      </div>
    </main>
  )
}
