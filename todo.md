# Incremental Developer TODO List (`mdapp`)

Each item is sized like a real atomic commit—small enough to review easily, introducing 1–2 Electron concepts at a time, and leaving the app in a runnable state after every milestone.

---

## Milestone 1: Bootstrap Electron + React (Hello Desktop Window)
*Electron concepts: `app` lifecycle, `BrowserWindow`, `electron-vite` 3-target build*

- [x] **1.1 Scaffold project & tooling**
  - Create `package.json`, `electron.vite.config.ts`, `tsconfig.json` / `tsconfig.node.json` / `tsconfig.web.json`, and install dependencies (`electron`, `electron-vite`, React, Tailwind CSS v4).
- [x] **1.2 Minimal Main Process + Renderer**
  - Add `src/main/index.ts` (`app.whenReady()`, `BrowserWindow`, `window-all-closed`, `activate`) and a placeholder `src/renderer/src/App.tsx`.
- [x] **1.3 Smoke test**
  - Verified `npm run typecheck`, `npm run build`, and Electron `v35.7.5` binary (ready for `npm run dev`).

---

## Milestone 2: Preload Bridge & First IPC Round-Trip
*Electron concepts: `contextIsolation`, `contextBridge`, `ipcRenderer.invoke` ↔ `ipcMain.handle`*

- [x] **2.1 Define shared IPC types**
  - Create `src/shared/types.ts` with core data types (`Notebook`, `Note`, `Tag`, `ElectronAPI`) and IPC channel names.
- [x] **2.2 Add Preload bridge**
  - Create `src/preload/index.ts` using `contextBridge.exposeInMainWorld('api', ...)` and declare `window.api` in `src/renderer/src/env.d.ts`.
- [x] **2.3 Verify Main ↔ Renderer IPC**
  - Wire a small initial IPC call (`getAppInfo` and `ping`) and confirm React receives typed data from the Main process with `nodeIntegration: false`.

---

## Milestone 3: Local SQLite Database (`node:sqlite`)
*Electron concepts: `app.getPath('userData')`, keeping DB access strictly in Main process*

- [x] **3.1 Implement SQLite layer (`src/main/db.ts`)**
  - Open `notes.db` in `app.getPath('userData')` with WAL mode and foreign keys enabled.
  - Create tables (`notebooks`, `notes`, `tags`, `note_tags`) and seed a `"Getting Started"` notebook + welcome note on first run.
- [x] **3.2 Add CRUD queries & unit tests (`src/main/db.test.ts`)**
  - Implement repository functions for notebooks, notes (with search, pin, filter), and tags.
  - Write unit tests against `:memory:` SQLite and verify `npm test` passes.
- [x] **3.3 Expose DB operations via IPC (`src/main/ipc.ts`)**
  - Register `ipcMain.handle` routes for all notebook, note, and tag operations and expose them in `src/preload/index.ts`.

---

## Milestone 4: Inkdrop-Inspired 3-Pane UI Skeleton
*Focus: Clean React desktop layout connected to live SQLite data*

- [x] **4.1 Build 3-pane layout shell (`src/renderer/src/App.tsx` + `index.css`)**
  - Set up theme CSS variables, scrollbars, and the 3-column layout (Sidebar | Note List | Editor Pane) with top workspace bar.
  - Load initial notebooks, notes, and tags on mount via `window.api`.
- [x] **4.2 Build `Sidebar.tsx`**
  - All Notes & Pinned filters with counts.
  - Notebooks list with create, rename, and delete actions.
  - Tags cloud with counts.
- [x] **4.3 Build `NoteList.tsx`**
  - Debounced search bar, `+ New Note` button, and note cards showing title, snippet, timestamp, pin icon, and tag pills.

---

## Milestone 5: Markdown Editor & Live Preview
*Focus: Developer-grade Markdown editing experience*

- [x] **5.1 Build `MarkdownPreview.tsx`**
  - Render Markdown with `react-markdown`, `remark-gfm` (tables, task lists, strikethrough), and `rehype-highlight` (code syntax highlighting).
- [x] **5.2 Build `EditorPane.tsx`**
  - Integrate CodeMirror 6 (`@uiw/react-codemirror` + `@codemirror/lang-markdown`) with custom dark theme and syntax highlighting.
  - Add note header: editable title, notebook selector, status selector, colored tag chips, pin toggle, view mode switcher (`Editor` | `Split` | `Preview`), zen mode, and delete button.
  - Wire debounced auto-save (~400ms) with a subtle `Saving...` / `Saved` indicator.

---

## Milestone 6: Native Desktop Features (Dialogs, Menu, Theme, Links)
*Electron concepts: `dialog`, `Menu` + accelerators, `webContents.send`, `nativeTheme`, `shell.openExternal`*

- [ ] **6.1 Native Import & Export `.md` (`dialog`)**
  - Add `dialog.showOpenDialog` (import `.md` into active notebook) and `dialog.showSaveDialog` (export current note as `.md`) in `src/main/ipc.ts` and hook up UI buttons.
- [ ] **6.2 Native Application Menu & Shortcuts (`src/main/menu.ts`)**
  - Add File/Edit/View menus with accelerators (`Ctrl/Cmd+N`, `Ctrl/Cmd+Shift+N`, `Ctrl/Cmd+I`, `Ctrl/Cmd+E`, `Ctrl/Cmd+\`, `Ctrl/Cmd+P`) sending events to Renderer via `webContents.send`.
  - Subscribe cleanly in `App.tsx` with unsubscribe on unmount.
- [ ] **6.3 Native Theme & Safe External Links (`nativeTheme` & `shell`)**
  - Sync System/Dark/Light theme between `nativeTheme` and React/CodeMirror.
  - Intercept external links in both `MarkdownPreview.tsx` and `webContents.setWindowOpenHandler` to open `http(s)://` URLs in the user's real browser via `shell.openExternal`.

---

## Milestone 7: Verification & Polish
- [ ] **7.1 Run automated checks**
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
- [ ] **7.2 Manual desktop walkthrough**
  - Verify persistence across restarts, keyboard shortcuts, Import/Export dialogs, theme switching, and external link handling.
