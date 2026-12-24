# QuillMark (`mdapp`) — Step-by-Step Rebuild TODO

A clean, incremental checklist to rebuild QuillMark from scratch — **one small commit at a time**.
Every task leaves the app compiling, runnable, and verifiable before moving to the next.

---

## Phase 1: Project Scaffold & Electron Security Shell

- [ ] **1.1 Initialize project & build tooling**
  - Set up `package.json`, `electron.vite.config.ts`, `tsconfig.node.json`, `tsconfig.web.json`, Tailwind CSS v4, and `.gitignore` (including `*.tsbuildinfo`, `dist/`, `out/`).
  - Add scripts: `dev`, `build`, `preview`, `typecheck`, `test`.
  - *Verify:* `npm run typecheck` passes.

- [ ] **1.2 Minimal Electron Main process** (`src/main/index.ts`)
  - Create `BrowserWindow` (`minWidth: 420`, `minHeight: 360`), hide the default top menu bar (`Menu.setApplicationMenu(null)` + `autoHideMenuBar: true`), and gate `app.disableHardwareAcceleration()` to `process.platform === 'linux'`.
  - Load `ELECTRON_RENDERER_URL` in dev and `out/renderer/index.html` in production.
  - *Verify:* `npm run dev` opens a blank dark window cleanly.

- [ ] **1.3 Secure Preload bridge & shared contract** (`src/shared/types.ts`, `src/preload/index.ts`, `src/renderer/src/env.d.ts`)
  - Enable `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
  - Define shared TypeScript interfaces (`Note`, `Notebook`, `Tag`, `NoteCounts`, `NoteStatus`, `IPC_CHANNELS`) and expose a typed `window.api` via `contextBridge.exposeInMainWorld`.
  - *Verify:* Renderer can call a test `window.api` ping and receive a response.

- [ ] **1.4 Renderer shell, CSP, fonts & theme tokens** (`src/renderer/index.html`, `src/renderer/src/main.tsx`, `src/renderer/src/index.css`)
  - Add strict Content Security Policy `<meta>` tag and `<title>QuillMark</title>`.
  - Import `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono`; configure SF Mono Regular fallback for editor/code.
  - Define Dark & Light CSS custom properties (`--bg-*`, `--text-*`, `--border-*`, `--accent-*`) and `@media (prefers-reduced-motion: reduce)`.
  - *Verify:* `npm run dev` renders themed typography with zero CSP console errors.

---

## Phase 2: Local SQLite Database & IPC Layer

- [ ] **2.1 SQLite schema, pragmas & seed data** (`src/main/db.ts`)
  - Create `NotesDatabase` using built-in `node:sqlite` (`DatabaseSync`), WAL mode, and `PRAGMA foreign_keys = ON`.
  - Create tables: `notebooks`, `notes` (with `status`, `is_pinned`, `deleted_at`), `tags`, `note_tags`.
  - Add indexes (`idx_notes_active_sort`, `idx_note_tags_tag_id`) and seed a Welcome note on first launch.
  - *Verify:* Launching the app creates `userData/notes.db`.

- [ ] **2.2 Notebook & Tag CRUD methods** (`src/main/db.ts`)
  - Implement `listNotebooks`, `createNotebook`, `renameNotebook`, `deleteNotebook`, `listTags`, and `setNoteTags` (auto-creating missing tags and pruning orphans).
  - *Verify:* Typecheck passes with clean return types.

- [ ] **2.3 Note CRUD, filtering, sorting & Trash methods** (`src/main/db.ts`)
  - Implement `listNotes(filter)` (by notebook, status, tag, search query, trash, and sort order), `getCounts()`, `createNote`, `updateNote`, `togglePinNote`, `duplicateNote`, `moveNoteToTrash`, `restoreNote`, `deleteNotePermanently`, and `emptyTrash`.
  - *Verify:* Typecheck passes.

- [ ] **2.4 Database unit test suite** (`src/main/db.test.ts`)
  - Add `node:test` tests against an `:memory:` SQLite DB covering CRUD, tags, search, sorting, counts, soft-delete/restore, permanent delete, and empty trash.
  - *Verify:* `npm test` passes all DB tests.

- [ ] **2.5 Wire IPC handlers & preload API** (`src/main/ipc.ts`, `src/preload/index.ts`)
  - Register `ipcMain.handle` routes for every DB method and expose matching `ipcRenderer.invoke` wrappers on `window.api`.
  - *Verify:* Renderer can fetch seeded notes via `window.api.listNotes()`.

---

## Phase 3: Pure Utilities & UI Primitives

- [ ] **3.1 Formatting helpers & unit tests** (`src/renderer/src/utils/format.ts`, `format.test.ts`, `colors.ts`, `src/renderer/src/lib/utils.ts`)
  - Implement `cn()`, relative date formatting, Markdown excerpt stripping, checklist progress parser (`done`/`total`), and word/line/character counter.
  - Write unit tests in `format.test.ts`.
  - *Verify:* `npm test` passes both DB and utility test suites.

- [ ] **3.2 Base UI primitives** (`src/renderer/src/components/ui/button.tsx`, `tooltip.tsx`, `resize-handle.tsx`)
  - Build `Button` (variants/sizes, suppressing Chromium's white focus ring on Super press).
  - Build `Tooltip` (dark arrowed hover popover with optional `shortcut` keycaps and `.animate-tooltip`).
  - Build `ResizeHandle` (pointer-drag horizontal splitter with hover highlight).
  - *Verify:* Typecheck passes.

- [ ] **3.3 Accessible `PopoverSelect` component** (`src/renderer/src/components/ui/popover-select.tsx`)
  - Build custom dropdown trigger + floating menu with optical vertical text centering, `ArrowUp`/`ArrowDown`/`Enter`/`Escape` keyboard navigation, outside-click dismissal, and ARIA roles.
  - *Verify:* Typecheck passes.

---

## Phase 4: 3-Pane Workspace & Navigation

- [ ] **4.1 Root workspace state & resizable 3-pane layout** (`src/renderer/src/App.tsx`)
  - Load notebooks, tags, counts, and filtered notes from `window.api`.
  - Render Sidebar + `ResizeHandle` + NoteList + `ResizeHandle` + Editor placeholder.
  - *Verify:* All 3 panes render and resize smoothly by dragging handles.

- [ ] **4.2 Sidebar navigation** (`src/renderer/src/components/Sidebar.tsx`)
  - Add **All Notes**, **Notebooks** (inline create, rename, delete), collapsible **Status** (`Active`, `On Hold`, `Completed`, `Dropped`) and **Tags** sections with smooth CSS Grid collapse (`grid-rows-[1fr]` ↔ `grid-rows-[0fr]`), **Trash** with count badge, Theme toggle, and Import `.md` button.
  - *Verify:* Clicking any filter updates the note list live.

- [ ] **4.3 Note List pane** (`src/renderer/src/components/NoteList.tsx`)
  - Add live search input, New Note button, and persisted Sort selector (`Date Updated`, `Date Created`, `Title A–Z`).
  - Render flush note rows with title, pinned icon, relative time, excerpt, mini checklist progress bar, and tight monochrome tag pills.
  - Show a Trash header banner with **Empty Trash** when viewing Trash.
  - *Verify:* Searching, sorting, creating, and selecting notes all work.

- [ ] **4.4 History navigation & Command Palette** (`src/renderer/src/components/CommandPalette.tsx`, `src/renderer/src/App.tsx`)
  - Track Back / Forward note history stacks in `App.tsx`.
  - Build `Ctrl+K` Command Palette for instant note search, notebook switching, and quick actions (New Note, Toggle Theme, Toggle Zen, etc.).
  - *Verify:* `Ctrl+K` opens, filters, navigates via keyboard, and executes actions.

---

## Phase 5: CodeMirror 6 Editor & Auto-Save

- [ ] **5.1 Editor theme & fenced code syntax highlighting** (`src/renderer/src/editor/editorTheme.ts`)
  - Build Dark (Tokyo Night) and Light CodeMirror 6 themes (`16px` / `28px` line-height, `'SF Mono', 'SFMono-Regular'` font stack, gutter-free layout).
  - Configure `markdown({ base: markdownLanguage, codeLanguages: languages })` from `@codemirror/language-data` for in-editor code block syntax highlighting.
  - Disable `highlightSelectionMatches: false` in `basicSetup`.
  - *Verify:* Typecheck passes.

- [ ] **5.2 EditorPane header, metadata & inline tag input** (`src/renderer/src/components/EditorPane.tsx`)
  - Build container-responsive top toolbar (Back/Forward, Sidebar toggle, View mode tabs with dedicated active underline bar, Zen mode toggle, Pin, Export, Trash/Restore/Delete Forever).
  - Add editable Title input, Notebook & Status `PopoverSelect` triggers, monochrome capsule tag pills (`rounded-full`, layout-stable `×` button), and zero-shift inline `"Add Tags"` input with floating autocomplete suggestions.
  - Use CSS container queries so tags stack cleanly below Notebook/Status on narrow widths.
  - *Verify:* Editing title, notebook, status, and tags updates both DB and NoteList.

- [ ] **5.3 Zero-loss debounced auto-save** (`src/renderer/src/App.tsx`, `src/renderer/src/components/EditorPane.tsx`)
  - Debounce body/title edits (`400ms`) with `pendingSaveRef` and `flushPendingSave()` called on note switch, unmount, and `beforeunload`.
  - Display `Saving…` / `Saved` / `Save failed` indicator + word/line/char counts in the Editor footer.
  - *Verify:* Rapidly editing and immediately switching notes or closing the window never loses characters.

- [ ] **5.4 Markdown formatting shortcuts & smart lists** (`src/renderer/src/editor/markdownKeymap.ts`)
  - Add `Ctrl+B` (bold), `Ctrl+I` (italic), `Ctrl+Shift+K` / ``Ctrl+` `` (inline code), `Ctrl+Shift+X` (strikethrough), `Tab`/`Shift+Tab` indent, and Enter auto-continuation for `- `, `- [ ] `, and `1. ` lists.
  - *Verify:* Formatting toggles and list continuation work smoothly in CodeMirror.

- [ ] **5.5 In-note Find & Replace** (`src/renderer/src/editor/editorTheme.ts`, `src/renderer/src/index.css`)
  - Enable `@codemirror/search` (`Ctrl+F` / `Ctrl+H`) and style `.cm-search` panels to match Dark and Light themes.
  - *Verify:* `Ctrl+F` and `Ctrl+H` find and replace text cleanly in both themes.

---

## Phase 6: Live GFM Preview & Split View

- [ ] **6.1 Memoized GFM Markdown Preview** (`src/renderer/src/components/MarkdownPreview.tsx`)
  - Render Markdown with `react-markdown`, `remark-gfm`, and `rehype-highlight` (Tokyo Night dark / clean light styles, `16px` body font, full-width reading area).
  - Wrap `MarkdownPreview` in `React.memo`, feed it `useDeferredValue(draftBody)`, and freeze updates when hidden in Editor-only mode.
  - *Verify:* Typing in large notes stays lag-free.

- [ ] **6.2 Interactive Preview checkboxes & Copy Code button** (`src/renderer/src/components/MarkdownPreview.tsx`)
  - Compute clicked checkbox index from the DOM (Safe under React StrictMode) to toggle the corresponding `- [ ]` / `- [x]` line in the Markdown source and auto-save.
  - Add an always-visible **Copy** button with `Copied ✓` feedback on fenced code blocks.
  - *Verify:* Clicking checkboxes updates the editor source and NoteList progress bar; Copy Code copies cleanly.

- [ ] **6.3 Editor / Split / Preview modes & bidirectional sync-scroll** (`src/renderer/src/components/EditorPane.tsx`)
  - Keep both CodeMirror and Preview mounted (`flexGrow: 100 | splitRatio | 0`, `flexBasis: 0px`) so switching modes preserves cursor, scroll, and undo history, with a draggable `ResizeHandle` in Split mode.
  - Implement proportional bidirectional scroll syncing between Editor and Preview in Split mode.
  - *Verify:* Scrolling either pane in Split mode smoothly tracks the other without feedback loops.

---

## Phase 7: Smooth Motion & Instant 1-Frame Line Wrap

- [ ] **7.1 Non-clipping drawer glides & Zen mode** (`src/renderer/src/App.tsx`, `src/renderer/src/index.css`)
  - Slide Sidebar and NoteList off-screen intact via `margin-left: -width` (`420ms cubic-bezier(0.16, 1, 0.3, 1)`), switching to `transition-none` while dragging `ResizeHandle`.
  - Add Zen/Focus mode that hides both Sidebar and NoteList together.
  - *Verify:* Toggling Sidebar or Zen mode glides panes smoothly without text squishing inside them.

- [ ] **7.2 Instant 1-frame Editor & Preview line wrap** (`src/renderer/src/components/EditorPane.tsx`)
  - In `useLayoutEffect`, compute the exact target inner widths (`lockedWidths.editor` & `lockedWidths.preview`) before frame 1 whenever Sidebar/Zen toggles and release them after `440ms`, so Markdown lines wrap **once instantaneously** instead of jittering across frames.
  - Add crisp `150ms` opacity fade when switching between Editor, Split, and Preview.
  - *Verify:* Expanding/collapsing Sidebar or Zen mode wraps Editor & Preview text in a single instant snap while panels glide smoothly.

---

## Phase 8: Vim Keybindings

- [ ] **8.1 Vim extension & system clipboard yank** (`src/renderer/src/editor/vimExtension.ts`)
  - Integrate `@replit/codemirror-vim` with `jj` → `<Esc>` in Insert mode, `j` → `gj` and `k` → `gk` in Normal/Visual modes for wrapped prose, and `:w` as a clean no-op.
  - Wrap `Vim.getRegisterController().pushText` to copy yanks/deletes to the OS clipboard via `navigator.clipboard.writeText` (respecting black-hole `"_`).
  - *Verify:* `jj`, `yy`, `j`/`k`, and pasting into an external app all work.

- [ ] **8.2 Vim status badge, toggle & shortcut protection** (`src/renderer/src/components/EditorPane.tsx`, `markdownKeymap.ts`, `index.css`)
  - Add color-coded mode badge (`NORMAL`/`INSERT`/`VISUAL`/`V-LINE`/`V-BLOCK`/`REPLACE`) and persisted `VIM` toggle (`quillmark:vim-mode`) in the editor footer, plus `.cm-fat-cursor` and `.cm-vim-panel` CSS.
  - Route Markdown & Search shortcuts (`Ctrl+F`/`H`/`B`/`I`/`Shift+K`/`Shift+X`) through `Prec.highest(EditorView.domEventHandlers({ keydown }))` so they work even in Vim Normal/Visual modes, while `Enter`/`Tab` yield to Vim in non-insert modes.
  - *Verify:* `Ctrl+B`, `Ctrl+F`, and app shortcuts work reliably in Vim Normal mode.

---

## Phase 9: Native Desktop Integration & Persistence

- [ ] **9.1 Global app shortcuts & tooltip keycaps** (`src/renderer/src/App.tsx`, `EditorPane.tsx`, `Sidebar.tsx`, `NoteList.tsx`)
  - Register capture-phase (`{ capture: true }`) shortcuts: `Ctrl+K` (Command Palette), `Ctrl+N` (New Note), `Ctrl+\` (Toggle Sidebar), `Ctrl+E` (Show Editor + auto-focus CodeMirror), `Ctrl+Shift+S` (Split View), `Ctrl+P` (Show Preview), `Ctrl+Shift+D` (Zen Mode), and `Alt+1`–`Alt+5` (Note Status).
  - Pass `shortcut` props to all toolbar `Tooltip`s.
  - *Verify:* Every shortcut works from anywhere (including inside Vim Normal mode), and `Ctrl+E` focuses the editor cursor.

- [ ] **9.2 Native dialogs, external links & theme push sync** (`src/main/index.ts`, `src/main/ipc.ts`, `src/renderer/src/App.tsx`)
  - Add Import `.md` (`dialog.showOpenDialog`) and Export `.md` (`dialog.showSaveDialog`).
  - Intercept `window.open` / `target="_blank"` with a URL allowlist and open via `shell.openExternal`.
  - Add `SYSTEM_CONFIRM` (`dialog.showMessageBox`) for destructive actions (**Empty Trash**, **Delete Forever**, **Delete Notebook**).
  - Push `nativeTheme` updates from Main to Renderer (`THEME_UPDATED`).
  - *Verify:* Import, export, confirmation modals, external links, and Dark/Light switching all work natively.

- [ ] **9.3 Native right-click context menus** (`src/main/ipc.ts`, `src/renderer/src/components/NoteList.tsx`, `Sidebar.tsx`)
  - Add `Menu.buildFromTemplate` + `popup()` IPC for right-clicking Notes (Pin, Duplicate, Export `.md`, Move to Trash, Restore, Delete Forever) and Notebooks (Rename, Delete).
  - *Verify:* Right-clicking notes and notebooks opens native OS menus that trigger the right actions.

- [ ] **9.4 Local image paste/drop & `quillmark-asset://` protocol** (`src/main/index.ts`, `src/main/ipc.ts`, `src/renderer/src/editor/imagePaste.ts`, `MarkdownPreview.tsx`, `index.html`)
  - Register privileged `quillmark-asset` scheme before `app.whenReady()` and serve `userData/assets/<filename>` via `protocol.handle` + `net.fetch` with strict filename/path-traversal validation.
  - Add `ASSETS_SAVE_IMAGE` IPC (MIME allowlist: `png`, `jpg`, `gif`, `webp`, `svg`, `avif`).
  - Handle clipboard `paste` and file `drop` in CodeMirror, inserting `![alt](quillmark-asset://local/<filename>)`.
  - Whitelist `quillmark-asset:` in `index.html` CSP `img-src` and `MarkdownPreview` `urlTransform`.
  - *Verify:* Pasting a screenshot or dropping an image renders inline in Preview and persists across restarts.

- [ ] **9.5 Window geometry persistence** (`src/main/windowState.ts`, `src/main/index.ts`)
  - Save & restore `{ x, y, width, height, isMaximized }` in `userData/window-state.json`, validating bounds against `screen.getAllDisplays()` and flushing synchronously on `close`.
  - *Verify:* Resizing/moving/maximizing and relaunching restores the exact window state.

- [ ] **9.6 Workspace session persistence** (`src/renderer/src/App.tsx`)
  - Persist and restore `activeNav` (with fallback to `{ type: 'all' }` if the saved notebook/tag was deleted), `selectedNoteId`, `viewMode`, `sidebarOpen`, and `zenMode` in `localStorage`.
  - *Verify:* Opening a specific notebook/note/view mode and relaunching restores the exact workspace state.

---

## Phase 10: Packaging & Final Verification

- [ ] **10.1 App icon & Linux `.AppImage` build** (`build/icon.svg`, `build/icon.png`, `electron-builder.yml`, `package.json`)
  - Create SVG icon and rasterize `512×512` `build/icon.png`.
  - Configure `electron-builder.yml` (`appId: com.quillmark.app`, `productName: QuillMark`, `syncDesktopName: true`) and `"dist:linux"` script.
  - *Verify:* `npm run dist:linux` outputs an executable `dist/QuillMark-0.1.0.AppImage`.

- [ ] **10.2 Full verification gate**
  - Run `npm run typecheck`, `npm test`, `npm run build`, and launch the packaged `.AppImage` to smoke-test notes, Vim, images, shortcuts, and session restore.
