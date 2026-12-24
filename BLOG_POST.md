---
title: "How I Built QuillMark: A Local-First Markdown Desktop App with Electron, React, and SQLite"
description: "The architecture, engineering trade-offs, and lessons learned from building a fast, local-first Markdown workspace from scratch."
tags: ["electron", "react", "typescript", "sqlite", "codemirror", "desktop-apps"]
---

# How I Built QuillMark: A Local-First Markdown Desktop App with Electron, React, and SQLite

Most note-taking apps today either lock your notes behind a cloud subscription, feel sluggish after a few hundred notes, or bury simple writing under layers of visual clutter. I wanted something different: a fast, distraction-free, **local-first Markdown workspace** that stores everything on my own machine, supports Vim keybindings, and stays out of my way.

So I built **QuillMark** — a desktop Markdown app powered by **Electron, React, TypeScript, CodeMirror 6, and SQLite**.

![QuillMark Demo](./mdapp-demo.gif)

This post walks through how I designed and built it, the technical decisions that kept it lean and secure, and the real-world pitfalls I ran into along the way.

---

## 1. Defining the Core Experience

Before writing code, I narrowed the scope down to the features I actually use every day as a developer:

- **3-pane resizable workspace**: Notebooks, statuses, and tags on the left; a searchable note list in the middle; and the Markdown editor/preview on the right — plus a **Zen Mode** when I just want to write.
- **Serious editing ergonomics**: CodeMirror 6 with Editor / Split / Preview views, optional **Vim mode**, smart list continuation, inline formatting shortcuts, and Find & Replace.
- **Workflow organization**: Notebooks, inline tags, pinning, note statuses (`Active`, `On Hold`, `Completed`, `Dropped`), and a recoverable Trash bin.
- **True local ownership**: Every note lives in a single SQLite file on disk, with `.md` import/export and local pasted image attachments.

---

## 2. The Architecture: Three Isolated Worlds

Coming from a React and TypeScript background, the biggest mental shift with Electron is understanding that your app runs across **two separate runtimes** connected by a strict security boundary:

```text
┌────────────────────────────────────────────────────────┐
│  Renderer Process (React 19 + TypeScript + Tailwind)   │
│  UI, State, CodeMirror 6, react-markdown Preview       │
└───────────────────────────┬────────────────────────────┘
                            │  window.api (Typed IPC)
┌───────────────────────────▼────────────────────────────┐
│  Preload Script (contextBridge)                        │
│  Exposes ONLY explicit, typed methods to React         │
└───────────────────────────┬────────────────────────────┘
                            │  ipcRenderer.invoke / ipcMain.handle
┌───────────────────────────▼────────────────────────────┐
│  Main Process (Node.js)                                │
│  BrowserWindow, SQLite DB, File Dialogs, Context Menus │
└────────────────────────────────────────────────────────┘
```

### Why this separation matters
In Electron, enabling `nodeIntegration` in the renderer is a classic security mistake—if any rendered Markdown or script ever bypassed sanitization, it would have full access to the user's filesystem.

Instead, QuillMark enforces:
- `contextIsolation: true` and `nodeIntegration: false`
- A single shared TypeScript contract (`src/shared/types.ts`) defining every IPC channel and payload
- A thin **Preload** layer (`contextBridge.exposeInMainWorld('api', ...)`) so React calls `await window.api.listNotes(filter)` with full TypeScript autocomplete—feeling just like a typed REST client, without ever touching Node APIs directly.

---

## 3. Zero-Hassle Local Persistence with Built-In `node:sqlite`

Early on, I assumed SQLite in Electron meant wrestling with native C++ addons (`better-sqlite3`) and rebuilding binaries every time Electron or Node updated.

Instead, I used Node's built-in **`node:sqlite`** (`DatabaseSync`):

- **Zero native compilation**: No `node-gyp`, no ABI mismatch headaches between Electron and unit tests.
- **Fast, synchronous local queries**: All notebooks, notes, tags, and join tables live in a single `notes.db` file inside Electron's `userData` directory.
- **Testable out of the box**: Unit tests run directly against `:memory:` databases using Node's built-in `node --test` runner.

The schema stays clean and relational: `notebooks`, `notes` (with `status`, `is_pinned`, and soft-delete `deleted_at`), `tags`, and a `note_tags` join table.

---

## 4. Building a Responsive Markdown Editor (CodeMirror 6 + Vim)

A Markdown app lives or dies by how good typing feels. I chose **CodeMirror 6** over a plain `<textarea>` or heavy WYSIWYG editor because it handles large documents effortlessly and exposes a composable extension system.

A few details that made a huge difference in daily use:

- **Smart list continuation**: Pressing `Enter` inside a bullet list, numbered list, or `- [ ]` task list automatically continues the next item (and exits cleanly when pressing `Enter` on an empty item).
- **Vim mode without breaking app shortcuts**: Adding `@replit/codemirror-vim` was straightforward, *except* Vim's Normal mode naturally wants to capture shortcuts like `Ctrl+F`, `Ctrl+B`, and `Ctrl+I`. Registering QuillMark's formatting and search handlers at `Prec.highest` lets both Vim navigation and familiar formatting shortcuts coexist cleanly.
- **Live GFM preview**: Rendered with `react-markdown`, `remark-gfm`, and `rehype-highlight` (`highlight.js`) for tables, task lists, and syntax-highlighted code blocks.

---

## 5. Handling Pasted Images Safely with a Custom Protocol

One feature I really wanted was pasting screenshots directly into a note without turning my Markdown into giant Base64 strings or breaking when moving files around.

Here's how QuillMark handles it:
1. When you paste or drop an image into CodeMirror, the renderer sends the raw bytes over IPC (`window.api.saveImage`).
2. The Main process saves the image into `<userData>/assets/` and returns a clean custom URL: `quillmark-asset://local/<filename>`.
3. On startup, Electron registers `quillmark-asset` as a privileged custom protocol (`protocol.registerSchemesAsPrivileged`) and serves files strictly from the `assets/` directory after validating and sanitizing the filename against path traversal.

The result is clean Markdown (`![image](quillmark-asset://local/...)`) that renders instantaneously offline and keeps the SQLite database small.

---

## 6. Keeping Electron Fast and Lightweight (Especially on Linux)

Electron has a reputation for eating RAM, so I paid close attention to keeping QuillMark lean:

- **Single `BrowserWindow`**: Every extra window spawns another Chromium renderer process. External links are intercepted via `setWindowOpenHandler` and opened in the user's default browser instead.
- **Disabling hardware acceleration on Linux**: On Linux Wayland with Intel integrated graphics, Chromium's GPU process can hit GBM/driver crashes (`ENOMEM`) and consume an extra 50–80 MB of memory. Calling `app.disableHardwareAcceleration()` on Linux fixed the driver crashes completely and noticeably lowered idle RAM—with zero visual downside for a text-focused app.
- **Debounced search & saves**: Search queries and note saves are debounced so rapid typing never floods IPC or SQLite.
- **Persistent window & session state**: Window bounds (`window-state.json`), active notebook, selected note, view mode, and sidebar/Zen state are restored automatically on relaunch so the app feels genuinely native.

---

## 7. Packaging as a Standalone Desktop App

Using `electron-vite` for bundling and `electron-builder` for distribution, a single command (`npm run dist:linux`) compiles the Main, Preload, and Renderer bundles and packages QuillMark into a portable **Linux AppImage** with desktop entry metadata and custom icons.

---

## Key Takeaways

Building QuillMark taught me that desktop development with Electron doesn't have to feel foreign if you already know React and TypeScript:

1. **Treat Main as your backend and Preload as your API client** — once the typed IPC layer is in place, 80% of the work is just clean React and TypeScript.
2. **Built-in platform APIs go a long way** — `node:sqlite`, `node --test`, `nativeTheme`, and Electron's `Menu` / `dialog` APIs eliminated several third-party dependencies.
3. **Small UX details matter most** — Command Palette (`Ctrl/Cmd+K`), smart list Enter behavior, window state restoration, and Zen Mode are what turned a weekend prototype into an app I actually use every day.

If you're curious about the implementation, check out the full source code on GitHub!
