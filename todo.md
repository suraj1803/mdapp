# QuillMark (`mdapp`) — Developer TODO List

Incremental, commit-sized milestones. Each step leaves the app runnable and testable.

---

## Phase 1: Foundation & v1 MVP (Completed)

- [x] **Milestone 1: Bootstrap Electron + React** — `electron-vite`, TypeScript, Tailwind CSS v4, `BrowserWindow`, Wayland stability
- [x] **Milestone 2: Preload Bridge & IPC** — `contextIsolation: true`, `contextBridge`, `ipcRenderer.invoke` ↔ `ipcMain.handle`
- [x] **Milestone 3: Local SQLite (`node:sqlite`)** — WAL mode, `notebooks`/`notes`/`tags`/`note_tags`, unit tests (`npm test`)
- [x] **Milestone 4: 3-Pane Resizable Workspace** — Sidebar, Note List with checklist progress, smooth sliding panels, `Ctrl+K` Command Palette
- [x] **Milestone 5: CodeMirror 6 + Live GFM Preview** — Split/Editor/Preview modes, Tokyo Night code blocks, monochrome tag pills, custom tooltips
- [x] **Milestone 6: Native Desktop Features** — Import/Export `.md` (`dialog`), safe external links (`shell.openExternal`), full Dark/Light themes (`nativeTheme`)

---

## Phase 2: Core Markdown Editor Must-Haves

### Milestone 7: Editor Productivity & Preview Polish
*Focus: Making writing and reading Markdown feel effortless*

- [x] **7.1 Markdown formatting shortcuts & list helpers**
  - Add `Ctrl+B` (bold), `Ctrl+I` (italic), `Ctrl+Shift+K` / ``Ctrl+` `` (inline code), `Ctrl+Shift+X` (strikethrough), `Tab`/`Shift+Tab` indent, and Enter auto-continuation for `- `, `- [ ] `, and `1. ` lists in CodeMirror 6.
- [x] **7.2 In-note Find & Replace (`Ctrl+F` / `Ctrl+H`)**
  - Enable and style CodeMirror's built-in `@codemirror/search` panel to match Dark and Light themes.
- [x] **7.3 Interactive checkboxes & Copy Code button in Preview**
  - Click any `- [ ]` / `- [x]` checkbox in Preview to toggle it in the Markdown source and auto-save.
  - Add a subtle hover **Copy** button (with `Copied ✓` feedback) on fenced code blocks in Preview.
- [x] **7.4 Sync-scroll in Split mode**
  - Keep Editor and Preview scroll positions aligned while writing in Split view.

---

### Milestone 8: Safety Net & Organization
*Focus: Never losing work and faster note management*

- [x] **8.1 Trash (Soft Delete, Restore & Empty Trash)**
  - Add `deleted_at` column migration in `src/main/db.ts` + unit tests in `src/main/db.test.ts`.
  - Add **Trash** section in `Sidebar.tsx` with Restore and Delete Forever / Empty Trash actions.
- [x] **8.2 Note List sort selector**
  - Wire a compact sort dropdown/toggle in `NoteList.tsx` (`Date Updated`, `Date Created`, `Title A–Z`).
- [x] **8.3 Native Right-Click Context Menus (`Menu.popup`)**
  - Add Electron `Menu.buildFromTemplate` + `popup()` IPC for right-clicking notes (Pin, Duplicate, Export `.md`, Move to Trash, Restore, Delete Forever) and notebooks (Rename, Delete).

---

### Milestone 9: Core Desktop Shortcuts, Window State & Images
*Focus: True native desktop feel*

- [x] **9.1 Core app keyboard shortcuts + Tooltip keycaps**
  - Wire `Ctrl+N` (New Note), `Ctrl+\` (Toggle Sidebar), `Ctrl+E` (Editor/Preview), `Ctrl+P` (Split View), `Ctrl+Shift+D` (Focus Mode).
  - Pass `shortcut` props into `Tooltip` so keycaps display cleanly on hover.
- [x] **9.2 Remember window size & position**
  - Save and restore `BrowserWindow` bounds (`width`, `height`, `x`, `y`, `isMaximized`) in `app.getPath('userData')/window-state.json`.
- [x] **9.3 Local image paste (`Ctrl+V`) + custom protocol**
  - Save pasted clipboard images to `userData/assets/` via Main IPC and serve them securely via `protocol.handle('quillmark-asset', ...)`, inserting `![image](quillmark-asset://...)` into the editor.

---

### Milestone 10: Packaging (Optional Ship Step)
- [x] **10.1 Package as Linux `.AppImage`**
  - Configure `electron-builder` so QuillMark can be launched directly from the desktop app launcher.
