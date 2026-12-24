# QuillMark

A minimal, local-first Markdown note-taking desktop workspace built with **Electron**, **React**, **TypeScript**, and **SQLite**.

![QuillMark Demo](./mdapp-demo.gif)

---

## Features

- **3-Pane Resizable Workspace**: Notebooks/Statuses/Tags sidebar, searchable note list, and Markdown editor/preview with collapsible sidebar and **Zen Mode**.
- **CodeMirror 6 Markdown Editor**:
  - Editor, Split, and Preview modes
  - Optional **Vim mode** (`@replit/codemirror-vim`)
  - Smart list continuation (bullets, numbered lists, task lists)
  - Formatting shortcuts (bold, italic, inline code, strikethrough) and in-editor Find & Replace
- **Rich Markdown Preview**: GitHub Flavored Markdown (tables, task lists, strikethrough) with syntax-highlighted code blocks via `react-markdown`, `remark-gfm`, and `rehype-highlight`.
- **Organization & Workflow**:
  - Notebooks (create, rename, delete) and inline Tags
  - Note statuses: `None`, `Active`, `On Hold`, `Completed`, `Dropped`
  - Pinning, note duplication, instant search, and Trash (soft delete, restore, empty trash)
- **Desktop Integration**:
  - Command Palette (`Ctrl/Cmd+K`)
  - Native right-click context menus for notes and notebooks
  - Markdown `.md` file import & export
  - Pasted image attachments stored locally and served safely via the `quillmark-asset://` protocol
  - System / Dark / Light theme support and persistent window size & position
- **Local-First SQLite Storage**: Uses Node's built-in `node:sqlite` (`DatabaseSync`) — fast, local, and requires no native C++ rebuilds.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Desktop Shell | Electron 35, `electron-vite`, `electron-builder` |
| UI | React 19, TypeScript 5, Tailwind CSS 4, Lucide Icons |
| Editor | CodeMirror 6 (`@uiw/react-codemirror`, `@replit/codemirror-vim`) |
| Preview | `react-markdown`, `remark-gfm`, `rehype-highlight`, `highlight.js` |
| Database | SQLite via Node built-in `node:sqlite` |
| Fonts | Inter Variable, JetBrains Mono Variable (`@fontsource-variable`) |

---

## Getting Started

### Prerequisites

- **Node.js** 22.5+ (for built-in `node:sqlite` and `node --test`)
- **npm**

### Install & Run in Development

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Electron with Vite HMR |
| `npm run build` | Build main, preload, and renderer bundles into `out/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript checks across Node (`main`/`preload`) and Web (`renderer`) |
| `npm test` | Run unit tests (`db.test.ts` and `format.test.ts`) using Node's test runner |
| `npm run dist:linux` | Build and package a Linux `AppImage` into `dist/` |
| `npm run dist:win` | Build and package Windows NSIS installer & portable `.exe` into `dist/` |

---

## Keyboard Shortcuts

### Global

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + K` | Toggle Command Palette |
| `Ctrl/Cmd + N` | Create new note |
| `Ctrl/Cmd + \` | Toggle sidebar |
| `Ctrl/Cmd + E` | Switch to Editor view |
| `Ctrl/Cmd + Shift + S` | Switch to Split view |
| `Ctrl/Cmd + P` | Switch to Preview view |
| `Ctrl/Cmd + Shift + D` | Toggle Zen Mode |

### Editor

| Shortcut | Action |
| --- | --- |
| `Ctrl/Cmd + F` / `Ctrl/Cmd + H` | Find & Replace in note |
| `Ctrl/Cmd + B` | Toggle **bold** (`**...**`) |
| `Ctrl/Cmd + I` | Toggle *italic* (`*...*`) |
| `Ctrl/Cmd + `` ` `` or `Ctrl/Cmd + Shift + K` | Toggle `` `inline code` `` |
| `Ctrl/Cmd + Shift + X` | Toggle ~~strikethrough~~ (`~~...~~`) |
| `Tab` / `Shift + Tab` | Indent / outdent (outside Vim Normal mode) |

---

## Project Structure

```text
├── build/                      # App icons (SVG/PNG) for packaging
├── electron-builder.yml        # Linux AppImage packaging config
├── electron.vite.config.ts     # Main, preload, and renderer Vite configs
├── CODEBASE_GUIDE.md           # Deep-dive walkthrough of the codebase
└── src/
    ├── main/                   # Electron Main Process (Node.js)
    │   ├── index.ts            # App lifecycle, BrowserWindow, custom asset protocol
    │   ├── db.ts               # SQLite schema & repository (node:sqlite)
    │   ├── db.test.ts          # SQLite unit tests
    │   ├── ipc.ts              # Typed ipcMain handlers, dialogs, context menus
    │   └── windowState.ts      # Window bounds persistence
    ├── preload/
    │   └── index.ts            # contextBridge exposing typed window.api
    ├── shared/
    │   └── types.ts            # Shared IPC channels & domain TypeScript types
    └── renderer/               # Electron Renderer Process (React + Tailwind)
        ├── index.html
        └── src/
            ├── App.tsx         # 3-pane layout, state coordination, shortcuts
            ├── components/     # Sidebar, NoteList, EditorPane, MarkdownPreview, CommandPalette, UI primitives
            ├── editor/         # CodeMirror theme, Markdown keymap, image paste, Vim extension
            └── utils/          # Formatting helpers, color utilities, tests
```

---

## Data Storage & Security

- **Local data** is stored in Electron's `userData` directory:
  - `notes.db` — SQLite database for notebooks, notes, and tags
  - `assets/` — Local images pasted into notes
  - `window-state.json` — Saved window dimensions and position
- **Security**: `contextIsolation: true`, `nodeIntegration: false`, typed `contextBridge` API (`window.api`), validated external URL opening, and strict filename sanitization on `quillmark-asset://` requests.
- **Linux note**: Hardware acceleration is disabled on Linux (`app.disableHardwareAcceleration()`) to avoid Wayland/Intel GBM driver crashes and keep memory usage low.

---

## Further Reading

See [CODEBASE_GUIDE.md](./CODEBASE_GUIDE.md) for a detailed architectural walkthrough of how the Main, Preload, and Renderer processes work together.
