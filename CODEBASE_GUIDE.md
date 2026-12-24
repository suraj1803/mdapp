# QuillMark (`mdapp`) — Hands-On Codebase Study Guide

This guide is designed to take you from *"I vibe-coded this app"* to **genuinely understanding every layer, file, function, and engineering trade-off** in QuillMark.

> **How to study with this guide:**
> 1. Work through **one lesson at a time** (about 15–20 minutes each).
> 2. Open the exact files listed at the top of each lesson in your editor as you read.
> 3. Before moving on, test yourself with the **Check Your Understanding** questions and try the **Mini Exercise** at the end of the lesson.

---

## Lesson 1: Electron's 3-Process Architecture & Security Model

**Files to open:**
- `electron.vite.config.ts`
- `src/shared/types.ts`
- `src/main/index.ts`
- `src/preload/index.ts`
- `src/renderer/src/env.d.ts`

### The Core Mental Model
Unlike a normal web app, an Electron desktop app runs **two completely different runtimes**:
1. **Main Process (`src/main/*`)** — A **Node.js** process. It has full OS access: filesystem (`fs`), SQLite (`node:sqlite`), native dialogs, OS menus, and `BrowserWindow`. It has **no DOM**.
2. **Renderer Process (`src/renderer/*`)** — A **Chromium browser tab** running React. It renders HTML/CSS/JS, but for security (`contextIsolation: true`, `nodeIntegration: false`) it is **blocked** from importing Node modules directly.
3. **Preload Script (`src/preload/index.ts`)** — A tiny trusted bridge that runs before React loads and exposes a narrow, explicitly typed `window.api` object using `contextBridge.exposeInMainWorld('api', api)`.

```mermaid
sequenceDiagram
  actor User
  participant React as Renderer (App.tsx)
  participant Preload as Preload (preload/index.ts)
  participant IPC as Main IPC (main/ipc.ts)
  participant DB as SQLite (main/db.ts)

  User->>React: Clicks "New Note" (or presses Ctrl+N)
  React->>Preload: window.api.createNote({ notebookId, title, body, status })
  Preload->>IPC: ipcRenderer.invoke('notes:create', input)
  IPC->>DB: db.createNote(input)
  DB-->>IPC: Returns created Note object
  IPC-->>Preload: Resolves Promise
  Preload-->>React: Returns Note
  React->>React: refreshData(created.id) -> updates state & selects note
```

### Key Code Concepts to Study
- **`electron.vite.config.ts`**: Notice there are **3 build targets** (`main`, `preload`, `renderer`). `externalizeDepsPlugin()` keeps Node/Electron deps external in `main`/`preload`, while `renderer` runs Vite + `@vitejs/plugin-react` + `@tailwindcss/vite`.
- **`src/shared/types.ts`**: The **contract** between both sides.
  - `IPC_CHANNELS`: String constants like `NOTES_CREATE: 'notes:create'`. If you ever rename a channel, TypeScript catches mismatches immediately.
  - `ElectronAPI`: Every function React is allowed to call on `window.api`.
- **`src/renderer/src/env.d.ts`**: Tells TypeScript that `window.api` exists globally and has type `ElectronAPI`.
- **`src/main/index.ts`**:
  - `app.disableHardwareAcceleration()` runs **before** `app.whenReady()` to prevent Intel/Wayland `gbm_pixmap_wayland` `ENOMEM` crashes on Linux.
  - `createMainWindow()` creates the `BrowserWindow`, sets `backgroundColor: '#0B0B0D'` (prevents a blinding white flash on boot), hides the default OS menu bar (`autoHideMenuBar: true` + `setMenuBarVisibility(false)`), and intercepts external links via `setWindowOpenHandler`.
  - `app.whenReady()` initializes `NotesDatabase`, registers IPC handlers (`registerIpcHandlers(db)`), opens the window, and listens to `nativeTheme.on('updated')` to push OS dark/light theme changes down to React.

### Check Your Understanding
1. Why can't `App.tsx` directly `import { DatabaseSync } from 'node:sqlite'`?
2. What is the difference between `ipcRenderer.invoke` (used for CRUD) and `ipcRenderer.on` (used for `onThemeUpdated`)?
3. Why does `onThemeUpdated` in `src/preload/index.ts` return a cleanup function `() => ipcRenderer.removeListener(...)`?

### Mini Exercise
Trace `window.api.getAppInfo()` across all 4 files (`types.ts` → `preload/index.ts` → `main/ipc.ts` → `env.d.ts`) and verify what fields `AppInfo` returns.

---

## Lesson 2: Local Persistence with SQLite

**Files to open:**
- `src/main/db.ts`
- `src/main/db.test.ts`

### The Core Mental Model
QuillMark uses Node's built-in **`node:sqlite` (`DatabaseSync`)** — meaning zero native C++ addons (`better-sqlite3` rebuilds) are needed. Because SQLite is local and synchronous in the Main process, queries complete in **under 1 millisecond**.

### Database Schema (`NotesDatabase.initSchema()`)
Study the 4 tables and their relationships:

```mermaid
erDiagram
  NOTEBOOKS ||--o{ NOTES : "contains (ON DELETE SET NULL)"
  NOTES ||--o{ NOTE_TAGS : "has"
  TAGS ||--o{ NOTE_TAGS : "applied to"

  NOTEBOOKS {
    TEXT id PK
    TEXT name
    INTEGER created_at
    INTEGER updated_at
  }
  NOTES {
    TEXT id PK
    TEXT notebook_id FK
    TEXT title
    TEXT body
    TEXT status
    INTEGER is_pinned
    INTEGER deleted_at
    INTEGER created_at
    INTEGER updated_at
  }
  TAGS {
    TEXT id PK
    TEXT name UK
  }
  NOTE_TAGS {
    TEXT note_id FK
    TEXT tag_id FK
  }
```

### Important Engineering Patterns in `src/main/db.ts`
1. **WAL Mode & Foreign Keys (`constructor`)**:
   - `PRAGMA journal_mode = WAL;` enables Write-Ahead Logging for fast, crash-safe writes.
   - `PRAGMA foreign_keys = ON;` is **off by default in SQLite!** Turning it on makes `ON DELETE SET NULL` (deleting a notebook keeps its notes unassigned) and `ON DELETE CASCADE` (deleting a note cleans up its `note_tags` rows) actually work.
2. **Zero-Downtime Schema Migration (`initSchema`)**:
   - Look at how `deleted_at` was added without breaking existing databases: it inspects `PRAGMA table_info(notes)` and only runs `ALTER TABLE notes ADD COLUMN deleted_at INTEGER DEFAULT NULL` if the column doesn't exist yet.
3. **Soft Delete (`trashNote`, `restoreNote`, `emptyTrash`)**:
   - Moving a note to Trash does **not** run `DELETE FROM notes`. It sets `deleted_at = Date.now()` and `is_pinned = 0`.
   - `listNotes(filter)` checks `filter.trashedOnly ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'`.
4. **Preventing N+1 Queries (`getTagsForNotes` + `mapNotes`)**:
   - Instead of running 1 SQL query per note to fetch its tags, `getTagsForNotes(noteIds)` fetches all tags for the entire list in **one** `WHERE nt.note_id IN (...)` query and groups them in a `Map<string, Tag[]>`.
5. **Orphan Tag Cleanup (`cleanupOrphanTags`)**:
   - Whenever a tag is removed from a note or a note is permanently deleted, `DELETE FROM tags WHERE id NOT IN (SELECT DISTINCT tag_id FROM note_tags)` automatically removes unused tags so the Sidebar never accumulates dead tags.
6. **In-Memory Unit Testing (`src/main/db.test.ts`)**:
   - Passing `':memory:'` to `new NotesDatabase(':memory:', { seed: false })` creates a blazing-fast throwaway database in RAM for each test. Run `npm test` to see all 5 tests finish in ~80ms.

### Check Your Understanding
1. What happens to notes inside a notebook when `deleteNotebook(id)` is called? Which SQL constraint makes that happen?
2. Why does `listNotebooks()` filter `AND n.deleted_at IS NULL` inside the `LEFT JOIN` clause instead of a `WHERE` clause? *(Hint: what happens to empty notebooks if you put it in `WHERE`?)*
3. Why does `duplicateNote(id)` need to copy rows from `note_tags` separately?

### Mini Exercise
Add a 6th unit test in `src/main/db.test.ts` that verifies `duplicateNote()` copies the note's tags and appends `(Copy)` to its title, then run `npm test`.

---

## Lesson 3: IPC Handlers & Native OS Integration

**Files to open:**
- `src/main/ipc.ts`

### Key Functions & Patterns to Study
1. **Thin CRUD Delegation (`registerIpcHandlers`)**:
   - Most handlers are 1-liners like `ipcMain.handle(IPC_CHANNELS.NOTES_UPDATE, (_event, id, patch) => db.updateNote(id, patch))`. Keeping business logic in `db.ts` and IPC wiring in `ipc.ts` makes the database testable without Electron!
2. **Native File Import & Export (`FILES_IMPORT_MARKDOWN`, `FILES_EXPORT_MARKDOWN`)**:
   - Uses `BrowserWindow.fromWebContents(event.sender)` so the OS file picker opens attached to the active window.
   - On import, `body.match(/^#\s+(.+)$/m)` extracts the first Markdown `# Heading` as the note title, falling back to the filename (`basename(filePath, extname(filePath))`).
   - On export, `sanitizeFilename(note.title)` strips characters illegal in Linux/Windows/macOS filenames (`<>:"/\|?*`).
3. **Link Security (`isSafeExternalUrl`)**:
   - Never pass an unvalidated string to `shell.openExternal(url)`! Parsing with `new URL(rawUrl)` and allowing only `http:` / `https:` prevents malicious Markdown links (like `file:///etc/passwd` or custom protocol exploits) from executing OS commands.
4. **Native Right-Click Context Menus (`CONTEXT_MENU_NOTE`, `CONTEXT_MENU_NOTEBOOK`)**:
   - `Menu.buildFromTemplate(template)` builds a real OS context menu.
   - Notice how `menu.popup({ window: win, callback: () => resolve(chosen) })` wraps Electron's callback-based menu inside a `Promise<NoteContextAction>` so React can simply `const action = await window.api.showNoteContextMenu(note.id)`.
5. **Two-Way Theme Sync (`THEME_GET`, `THEME_SET`, `THEME_UPDATED`)**:
   - Setting `nativeTheme.themeSource = mode` updates Electron's theme, then broadcasts `win.webContents.send(IPC_CHANNELS.THEME_UPDATED, state)` to every open window.

### Check Your Understanding
1. Why is `BrowserWindow.fromWebContents(event.sender)` used when opening `dialog.showOpenDialog`?
2. What does `showNoteContextMenu` resolve to if the user right-clicks a note and then clicks outside the menu without picking an option?

### Mini Exercise
Look at `CONTEXT_MENU_NOTE` in `src/main/ipc.ts` (lines 230–272). Notice how it shows a *different* menu when `note.deletedAt` is set (Trash view) vs active notes. Trace what happens in `App.tsx` (`handleNoteContextMenu`) when `'duplicate'` is returned.

---

## Lesson 4: React State Architecture & Workspace Orchestration

**Files to open:**
- `src/renderer/src/main.tsx`
- `src/renderer/src/App.tsx`
- `src/renderer/src/components/CommandPalette.tsx`

### The Core Mental Model
`App.tsx` is the **single state owner** for the 3-pane workspace. Child components (`Sidebar`, `NoteList`, `EditorPane`, `CommandPalette`) are mostly **presentational + local UI state** (like whether a dropdown is open or what's typed into an inline rename box).

### Key Patterns to Study in `App.tsx`
1. **Filtered vs Unfiltered State (`notes` vs `allNotes`)**:
   - `notes` holds only the notes matching `activeFilter` (e.g. a single notebook, tag, or search query) and feeds `NoteList`.
   - `allNotes` holds *all* non-trashed notes so `CommandPalette` (`Ctrl+K`) can always jump to any note and `Sidebar` counters (`totalNotesCount`, `pinnedNotesCount`, `statusCounts`) stay accurate regardless of which filter is active.
2. **Parallel Data Fetching (`refreshData`)**:
   - Uses `Promise.all([...])` to fetch notebooks, tags, filtered notes, all notes, and trashed notes in one parallel batch, then cleanly falls back `selectedNoteId` to `filteredNotes[0]?.id ?? null` if the previously selected note was deleted or filtered out.
3. **Debounced Auto-Save (`scheduleAutoSave`)**:
   - Typing every character updates `draftTitle` / `draftBody` immediately (0ms UI latency) and sets `saveState = 'saving'`.
   - A `400ms` timer in `saveTimerRef` resets on every keystroke. Only when you pause typing for 400ms does it call `window.api.updateNote(...)` and switch `saveState` to `'saved'`.
   - Notice the `useEffect` on `[selectedNote?.id]`: switching notes cancels any pending timer and syncs `draftTitle` / `draftBody` to the newly selected note.
4. **Avoiding Stale Closures with `useRef` (`createNoteRef`)**:
   - The global `keydown` listener (`Ctrl+K`, `Ctrl+N`, `Ctrl+\`, `Ctrl+E`, `Ctrl+P`, `Ctrl+Shift+D`) calls `createNoteRef.current()` so the event listener doesn't need to tear down and re-register on every render when `notebooks` or `activeNav` changes.
5. **Browser-Style Note Navigation History (`history`, `historyIndex`)**:
   - `selectNoteWithHistory(id)` slices off any forward history when you branch to a new note (just like a web browser's Back/Forward stack).
6. **Client-Side Sorting (`sortedNotes`)**:
   - Always sorts pinned notes first (`a.isPinned !== b.isPinned`), then applies `sortOrder` (`updated`, `created`, or `title` via `localeCompare`), persisted in `localStorage`.

### Check Your Understanding
1. Why is `searchInput` separated from `debouncedSearch` (`180ms` delay)?
2. In the global `keydown` handler in `App.tsx`, why do we check `key === 'k' && !e.shiftKey` instead of just `key === 'k'`? *(Hint: check `markdownKeymap.ts`!)*
3. Why does `CommandPalette` call `activeEl?.scrollIntoView({ block: 'nearest' })` when `activeIndex` changes?

### Mini Exercise
Trace what happens in `App.tsx` when you are viewing **Trash** (`activeNav.type === 'trash'`) and press `Ctrl+N` to create a new note. Why does `handleCreateNote` switch `activeNav` back to `{ type: 'all' }`?

---

## Lesson 5: CodeMirror 6 & Live Markdown Preview

**Files to open:**
- `src/renderer/src/components/EditorPane.tsx`
- `src/renderer/src/editor/markdownKeymap.ts`
- `src/renderer/src/components/MarkdownPreview.tsx`

### Part A: How CodeMirror 6 Works (`markdownKeymap.ts` + `EditorPane.tsx`)
CodeMirror 6 is built around **immutable state and transactions**:
- You never mutate the document string directly; you call `view.dispatch({ changes, selection })`.
- **`toggleWrap(marker)`** uses `view.state.changeByRange((range) => ...)` so it works even with **multiple cursors**. It handles 3 cases:
  1. Selection already includes `**word**` → unwrap to `word`.
  2. Markers sit right outside selection `**` + `word` + `**` → delete both markers.
  3. Plain text → wrap with `marker` and keep the inner text selected.
- **`handleMarkdownEnter(view)`** inspects the current line with regexes (`taskMatch`, `bulletMatch`, `orderedMatch`). If the list item has text, it inserts the next bullet/checkbox/incremented number; if the list item is empty, it clears the line to exit the list.
- **`Prec.high(keymap.of([...]))`** ensures our custom Markdown shortcuts take priority over CodeMirror's default keybindings.
- **Theming (`darkEditorTheme`, `lightEditorTheme`, `darkHighlightStyle`, `lightHighlightStyle`)**:
  - `EditorView.theme(...)` styles the editor chrome (gutter, cursor, selection, active line).
  - `HighlightStyle.define([...])` maps Lezer Markdown syntax tokens (`lezerTags.heading1`, `lezerTags.strong`, `lezerTags.link`, etc.) to colors.
  - Note: `@uiw/react-codemirror` defaults to `theme="light"`, so we pass `theme={isDark ? darkEditorTheme : lightEditorTheme}` directly on `<CodeMirror>`.

### Part B: Live GFM Preview (`MarkdownPreview.tsx`)
- **Pipeline**: Raw Markdown → `ReactMarkdown` → `remarkGfm` (tables, checklists, strikethrough) → `rehypeHighlight` (wraps code tokens in `.hljs-*` spans) → custom React `components` overrides:
  - `a`: Intercepts `http(s)://` clicks and calls `window.api.openExternal(href)`.
  - `pre`: Renders our framed `CodeBlock` component with `detectCodeLanguage()` (reads `language-*` from the child `<code>` className) and a `Copy` / `Copied` button.
  - `input`: Renders interactive checkboxes!
- **Interactive Checkboxes (`toggleTaskByIndex`)**:
  - When you click a checkbox in Preview, it finds its real DOM index via `containerRef.current.querySelectorAll('input[type="checkbox"]')`, then walks the raw Markdown line-by-line (skipping fenced code blocks `` ``` `` / `~~~`) to flip the matching `[ ]` ↔ `[x]` and calls `onContentChange(updated)`.

### Part C: Bidirectional Proportional Sync-Scroll (`EditorPane.tsx`)
- In Split mode, both `.cm-scroller` (CodeMirror) and `previewScrollRef` (Preview) listen to `scroll`.
- Moving one computes `ratio = from.scrollTop / (from.scrollHeight - from.clientHeight)` and sets `to.scrollTop = ratio * maxTo`.
- **The Ping-Pong Guard (`activeSource`)**: Setting `to.scrollTop` programmatically fires a `scroll` event on `to`! Without `activeSource` + a `50ms` release timer, Editor and Preview would trigger each other in an infinite jitter loop.

### Check Your Understanding
1. Why did we disable `highlightSelectionMatches: false` in `<CodeMirror basicSetup={...} />`?
2. Why does `toggleTaskByIndex` track `inCodeFence`? What bug would happen without it?
3. Why did we use `querySelectorAll('input[type="checkbox"]')` instead of incrementing a `let checkboxIndex = 0` variable during render? *(Hint: React 19 `<StrictMode>`!)*

### Mini Exercise
Look at `markdownKeymap.ts` lines 153–161. How would you add a `Mod-Shift-u` shortcut that wraps selected text in `<u>...</u>`? *(Tip: check whether `toggleWrap` assumes symmetric markers!)*

---

## Lesson 6: Layout Engineering, Design Tokens & Motion

**Files to open:**
- `src/renderer/src/index.css`
- `src/renderer/src/components/Sidebar.tsx`
- `src/renderer/src/components/NoteList.tsx`
- `src/renderer/src/components/ui/tooltip.tsx`
- `src/renderer/src/components/ui/popover-select.tsx`
- `src/renderer/src/components/ui/resize-handle.tsx`
- `src/renderer/src/utils/format.ts` & `colors.ts`

### Key UI Engineering Techniques to Study
1. **Token-Driven Dark & Light Themes (`index.css`)**:
   - Every color in the app is a CSS custom property on `:root` (dark) and `:root[data-theme='light']` (light): `--surface`, `--surface-sidebar`, `--surface-list`, `--surface-popover`, `--border-hairline`, `--on-surface`, `--accent-blue`, `--shadow-popover`.
   - Because components use `bg-[var(--surface-popover)]` instead of hardcoded hex colors, switching themes is instantaneous across every pane, tooltip, popover, and modal.
2. **Non-Clipping Drawer Glides (`App.tsx`)**:
   - Animating `width: 208px → 0` with `overflow-hidden` slices text off the right edge mid-animation.
   - Instead, Sidebar & NoteList keep their fixed `width` and animate **`margin-left: 0 → -width`** (`420ms cubic-bezier(0.16, 1, 0.3, 1)`), gliding off-screen intact like a native drawer.
3. **Instant 1-Frame Line Wrap During Smooth Drawer Glides (`EditorPane.tsx` `lockedWidths`)**:
   - Normally, when a side panel animates over 420ms, the editor next to it changes width on every single frame — causing text to re-wrap 25 times!
   - Our `useLayoutEffect` detects `layoutTransitionKey` changes and synchronously locks CodeMirror's and Preview's inner container widths to their **exact final target width before frame 1**, then releases the lock at `440ms`. Lines wrap **once, instantaneously**, while the sidebars glide smoothly!
4. **Persistent Mount View Switching (`EditorPane.tsx`)**:
   - Both Editor and Preview stay mounted using `flexGrow: 100 | splitRatio | 0` with `flexBasis: '0px'` and a `150ms` opacity fade. Switching `Editor ↔ Split ↔ Preview` wraps text once immediately and never loses your cursor, scroll position, or undo history.
5. **CSS Grid Collapsible Sections (`Sidebar.tsx`)**:
   - `grid-rows-[1fr]` ↔ `grid-rows-[0fr]` with `overflow-hidden` on the inner div smoothly animates unknown-height Status and Tags lists without JavaScript height calculations.
6. **Smart Portal Tooltips (`ui/tooltip.tsx`)**:
   - Renders via `createPortal(..., document.body)` so tooltips are never clipped by `overflow-hidden` panes.
   - Measures `getBoundingClientRect()`, clamps horizontally within viewport margins, and **auto-flips above** (`placement: 'top'`) when near the bottom edge of the window (like the `Import .md` and `Theme` buttons).
7. **Container Queries (`@container` in `EditorPane.tsx`)**:
   - Uses Tailwind's `@container` + `@[460px]:*` on `<main>` so the editor toolbar adapts to the *pane's* actual width (not the whole window width), preventing icon overlap in narrow tiled windows.

### Check Your Understanding
1. Why does `ResizeHandle` have a `7px`-wide invisible child div (`-left-[3px] -right-[3px]`) inside a `1px` border?
2. Why does `App.tsx` pass `isResizing` to disable CSS transitions while dragging a `ResizeHandle`?
3. What does `prefers-reduced-motion: reduce` in `index.css` do?

---

## Lesson 7: Real Bugs We Hit & Engineering Lessons Learned

Studying real bugs is the fastest way to level up. Here are the sharpest bugs solved in this codebase:

1. **Wayland + Intel iGPU Crash (`gbm_pixmap_wayland.cc` `ENOMEM`)**:
   - *Lesson*: Electron on Linux/Wayland interacts directly with GPU drivers. Always test GPU/display assumptions early and guard them before `app.whenReady()`.
2. **React 19 `<StrictMode>` Double-Render Checkbox Bug**:
   - *Lesson*: In dev mode, React 19 invokes render functions twice to catch impure renders. Mutating a counter variable during render doubled every checkbox index (`0, 2, 4...`). Computing the index from the real DOM at click time is 100% pure and `<StrictMode>`-safe.
3. **Nested `transition-[width]` Rubber-Banding**:
   - *Lesson*: Putting `transition: width` on a child whose width is `50%` of an animating parent re-triggers a new CSS transition on *every animation frame*. Use `flex-grow` (which stays constant during parent resize) or lock target widths instead.
4. **Global Shortcut Collision (`Ctrl+K` vs `Ctrl+Shift+K`)**:
   - *Lesson*: Always check modifier negations (`!e.shiftKey && !e.altKey`) on global `keydown` listeners, or `Ctrl+Shift+K` (inline code) will accidentally trigger `Ctrl+K` (Command Palette).
5. **Chromium Focus Outline vs Inset `box-shadow` Underlines**:
   - *Lesson*: Clearing `box-shadow: none` globally broke Tailwind's `shadow-[inset_0_-2px_0_...]` active tab underline. Using a real `<span>` for the `2px` underline and `outline: none` only is cleaner and more resilient.

---

## Appendix A: Complete File & Function Quick-Reference

| File | Primary Responsibility | Key Exports / Functions |
| --- | --- | --- |
| `src/shared/types.ts` | Shared IPC & data contract | `IPC_CHANNELS`, `Note`, `Notebook`, `Tag`, `NoteStatus`, `ElectronAPI` |
| `src/main/index.ts` | Electron app lifecycle & window | `createMainWindow()`, `app.whenReady()`, `nativeTheme.on('updated')` |
| `src/main/db.ts` | SQLite storage (`node:sqlite`) | `NotesDatabase` (`listNotebooks`, `listNotes`, `createNote`, `updateNote`, `duplicateNote`, `trashNote`, `restoreNote`, `deleteNote`, `emptyTrash`, `addTagToNote`, `removeTagFromNote`) |
| `src/main/db.test.ts` | Database unit tests | 5 `node:test` cases running on `:memory:` SQLite |
| `src/main/ipc.ts` | Main-process IPC & OS APIs | `registerIpcHandlers()`, `isSafeExternalUrl()`, `sanitizeFilename()` |
| `src/preload/index.ts` | Secure `window.api` bridge | `contextBridge.exposeInMainWorld('api', api)` |
| `src/renderer/src/main.tsx` | React bootstrap & fonts | Mounts `<App />` in `<StrictMode>` |
| `src/renderer/src/App.tsx` | Root state, shortcuts & layout | `App`, `refreshData`, `scheduleAutoSave`, `handleCreateNote`, `handleNoteContextMenu` |
| `src/renderer/src/components/Sidebar.tsx` | Left navigation & notebooks | `Sidebar`, `ActiveNav` |
| `src/renderer/src/components/NoteList.tsx` | Filtered/sorted note list | `NoteList`, `NoteSortOrder` |
| `src/renderer/src/components/EditorPane.tsx` | CodeMirror + Preview host | `EditorPane`, `EditorViewMode`, `StatusIcon` |
| `src/renderer/src/editor/markdownKeymap.ts` | CodeMirror 6 shortcuts | `toggleWrap`, `handleMarkdownEnter`, `markdownFormattingExtensions` |
| `src/renderer/src/components/MarkdownPreview.tsx` | GFM preview + checkboxes + copy | `MarkdownPreview`, `toggleTaskByIndex`, `CodeBlock`, `detectCodeLanguage` |
| `src/renderer/src/components/CommandPalette.tsx` | `Ctrl+K` quick switcher | `CommandPalette` |
| `src/renderer/src/components/ui/tooltip.tsx` | Edge-flipping hover tooltips | `Tooltip` |
| `src/renderer/src/components/ui/popover-select.tsx` | Custom select dropdown | `PopoverSelect` |
| `src/renderer/src/components/ui/resize-handle.tsx` | Draggable 1px pane divider | `ResizeHandle` |
| `src/renderer/src/components/ui/button.tsx` | Theme-driven button variants | `Button`, `buttonVariants` |
| `src/renderer/src/utils/format.ts` | Text & time formatters | `formatRelativeTime`, `extractExcerpt`, `getChecklistProgress` |
| `src/renderer/src/utils/colors.ts` | Tag style & status metadata | `getTagColor`, `STATUS_ITEMS` |
| `src/renderer/src/lib/utils.ts` | Tailwind class merger | `cn` |
| `src/renderer/src/index.css` | Theme tokens, animations, GFM CSS | `:root`, `[data-theme='light']`, `.animate-*`, `.markdown-preview`, `.cm-search` |

---

## Appendix B: The 4-Step Recipe to Build Any New Feature Yourself

When you're ready to build a feature without vibe-coding (for example, **Milestone 9.2** or **9.3** in `todo.md`), follow this exact sequence:

1. **Define the contract** in `src/shared/types.ts` (add to `IPC_CHANNELS`, add types, add method to `ElectronAPI`).
2. **Implement Main-process logic** in `src/main/db.ts` (if persisted) + write a test in `src/main/db.test.ts` + register handler in `src/main/ipc.ts`.
3. **Expose the bridge** in `src/preload/index.ts` (`ipcRenderer.invoke(...)`).
4. **Wire the UI** in `src/renderer/src/...` and verify everything with:
   ```bash
   npm run typecheck && npm test && npm run build
   ```
