import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import type {
  CreateNoteInput,
  Note,
  Notebook,
  NoteCounts,
  NoteFilter,
  NoteStatus,
  Tag,
  UpdateNoteInput
} from '../shared/types'

interface NotebookRow {
  id: string
  name: string
  created_at: number
  updated_at: number
  note_count: number
}

interface NoteRow {
  id: string
  notebook_id: string | null
  title: string
  body: string
  status: NoteStatus
  is_pinned: number
  deleted_at: number | null
  created_at: number
  updated_at: number
}

interface TagRow {
  id: string
  name: string
  note_count: number
}

interface NoteTagJoinRow {
  note_id: string
  id: string
  name: string
}

const WELCOME_NOTE_BODY = `# Welcome to mdapp

A minimal, local-first Markdown note-taking app built with **Electron**, **React**, **TypeScript**, and **SQLite**.

## Features in v1
- [x] Secure Electron architecture (Main + Preload + Renderer)
- [x] Local SQLite storage via built-in \`node:sqlite\`
- [ ] 3-pane workspace layout with live search
- [ ] CodeMirror 6 Markdown editor + GFM live preview
- [ ] Native menus, keyboard shortcuts, and Import/Export \`.md\`

## Syntax Highlighting Example

\`\`\`ts
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  listNotes: () => ipcRenderer.invoke('notes:list')
})
\`\`\`

## Quick Reference

| Feature | Electron Module |
| --- | --- |
| Desktop Window | \`BrowserWindow\` |
| Safe Bridge | \`contextBridge\` |
| Main ↔ Renderer | \`ipcMain\` / \`ipcRenderer\` |
| App Data Folder | \`app.getPath('userData')\` |
`

export class NotesDatabase {
  private readonly db: DatabaseSync

  constructor(dbPath: string, options?: { seed?: boolean }) {
    this.db = new DatabaseSync(dbPath)
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;')
    }
    this.db.exec('PRAGMA foreign_keys = ON;')
    this.initSchema()

    if (options?.seed !== false) {
      this.seedIfEmpty()
    }
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS notebooks (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY,
        notebook_id TEXT,
        title TEXT NOT NULL DEFAULT 'Untitled Note',
        body TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'none',
        is_pinned INTEGER NOT NULL DEFAULT 0,
        deleted_at INTEGER DEFAULT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (notebook_id) REFERENCES notebooks(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS tags (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
      );

      CREATE TABLE IF NOT EXISTS note_tags (
        note_id TEXT NOT NULL,
        tag_id TEXT NOT NULL,
        PRIMARY KEY (note_id, tag_id),
        FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_notes_notebook_id ON notes(notebook_id);
      CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes(updated_at DESC);
    `)

    // Safe migrations for existing databases
    const cols = this.db.prepare('PRAGMA table_info(notes)').all() as unknown as {
      name: string
    }[]
    if (!cols.some((c) => c.name === 'status')) {
      this.db.exec(`ALTER TABLE notes ADD COLUMN status TEXT NOT NULL DEFAULT 'none';`)
    }
    if (!cols.some((c) => c.name === 'deleted_at')) {
      this.db.exec(`ALTER TABLE notes ADD COLUMN deleted_at INTEGER DEFAULT NULL;`)
    }

    // Indexes that depend on migrated columns
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_notes_active_sort
        ON notes(deleted_at, is_pinned DESC, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_note_tags_tag_id
        ON note_tags(tag_id);
    `)
  }

  private seedIfEmpty(): void {
    const nbCount = this.db
      .prepare('SELECT COUNT(*) as count FROM notebooks')
      .get() as { count: number }
    const noteCount = this.db
      .prepare('SELECT COUNT(*) as count FROM notes')
      .get() as { count: number }

    if (nbCount.count > 0 || noteCount.count > 0) {
      return
    }

    const notebook = this.createNotebook('Getting Started')
    const welcome = this.createNote({
      notebookId: notebook.id,
      title: 'Welcome to mdapp',
      body: WELCOME_NOTE_BODY,
      status: 'active'
    })
    this.updateNote(welcome.id, { isPinned: true })
    this.addTagToNote(welcome.id, 'welcome')
    this.addTagToNote(welcome.id, 'electron')
  }

  close(): void {
    this.db.close()
  }

  // ── Notebooks ──────────────────────────────────────────────

  listNotebooks(): Notebook[] {
    const rows = this.db
      .prepare(
        `
        SELECT
          nb.id,
          nb.name,
          nb.created_at,
          nb.updated_at,
          COUNT(n.id) AS note_count
        FROM notebooks nb
        LEFT JOIN notes n ON n.notebook_id = nb.id AND n.deleted_at IS NULL
        GROUP BY nb.id
        ORDER BY nb.name COLLATE NOCASE ASC
        `
      )
      .all() as unknown as NotebookRow[]

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      noteCount: Number(row.note_count)
    }))
  }

  createNotebook(name: string): Notebook {
    const trimmed = name.trim()
    if (!trimmed) {
      throw new Error('Notebook name cannot be empty')
    }
    const id = randomUUID()
    const now = Date.now()
    this.db
      .prepare(
        'INSERT INTO notebooks (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)'
      )
      .run(id, trimmed, now, now)

    return { id, name: trimmed, createdAt: now, updatedAt: now, noteCount: 0 }
  }

  renameNotebook(id: string, name: string): Notebook {
    const trimmed = name.trim()
    if (!trimmed) {
      throw new Error('Notebook name cannot be empty')
    }
    const now = Date.now()
    const result = this.db
      .prepare('UPDATE notebooks SET name = ?, updated_at = ? WHERE id = ?')
      .run(trimmed, now, id)

    if (result.changes === 0) {
      throw new Error(`Notebook not found: ${id}`)
    }

    const updated = this.listNotebooks().find((nb) => nb.id === id)
    if (!updated) {
      throw new Error(`Notebook not found after update: ${id}`)
    }
    return updated
  }

  deleteNotebook(id: string): void {
    this.db.prepare('DELETE FROM notebooks WHERE id = ?').run(id)
  }

  // ── Notes ──────────────────────────────────────────────────

  private getTagsForNotes(noteIds: string[]): Map<string, Tag[]> {
    const map = new Map<string, Tag[]>()
    if (noteIds.length === 0) return map

    const placeholders = noteIds.map(() => '?').join(', ')
    const rows = this.db
      .prepare(
        `
        SELECT nt.note_id, t.id, t.name
        FROM note_tags nt
        INNER JOIN tags t ON t.id = nt.tag_id
        WHERE nt.note_id IN (${placeholders})
        ORDER BY t.name COLLATE NOCASE ASC
        `
      )
      .all(...noteIds) as unknown as NoteTagJoinRow[]

    for (const row of rows) {
      const existing = map.get(row.note_id) ?? []
      existing.push({ id: row.id, name: row.name, noteCount: 0 })
      map.set(row.note_id, existing)
    }
    return map
  }

  private mapNotes(rows: NoteRow[]): Note[] {
    const tagMap = this.getTagsForNotes(rows.map((r) => r.id))
    return rows.map((row) => ({
      id: row.id,
      notebookId: row.notebook_id,
      title: row.title,
      body: row.body,
      status: row.status ?? 'none',
      isPinned: row.is_pinned === 1,
      deletedAt: row.deleted_at ?? null,
      tags: tagMap.get(row.id) ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }))
  }

  listNotes(filter: NoteFilter = {}): Note[] {
    const conditions: string[] = []
    const params: (string | number)[] = []

    if (filter.trashedOnly) {
      conditions.push('n.deleted_at IS NOT NULL')
    } else {
      conditions.push('n.deleted_at IS NULL')
    }

    if (filter.notebookId) {
      conditions.push('n.notebook_id = ?')
      params.push(filter.notebookId)
    }

    if (filter.status) {
      conditions.push('n.status = ?')
      params.push(filter.status)
    }

    if (filter.pinnedOnly) {
      conditions.push('n.is_pinned = 1')
    }

    if (filter.tagId) {
      conditions.push(
        'EXISTS (SELECT 1 FROM note_tags nt WHERE nt.note_id = n.id AND nt.tag_id = ?)'
      )
      params.push(filter.tagId)
    }

    const search = filter.search?.trim()
    if (search) {
      conditions.push('(n.title LIKE ? OR n.body LIKE ?)')
      const pattern = `%${search}%`
      params.push(pattern, pattern)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
    const orderBy = filter.trashedOnly
      ? 'ORDER BY n.deleted_at DESC'
      : 'ORDER BY n.is_pinned DESC, n.updated_at DESC'

    const rows = this.db
      .prepare(
        `
        SELECT n.id, n.notebook_id, n.title, n.body, n.status, n.is_pinned, n.deleted_at, n.created_at, n.updated_at
        FROM notes n
        ${whereClause}
        ${orderBy}
        `
      )
      .all(...params) as unknown as NoteRow[]

    return this.mapNotes(rows)
  }

  getNote(id: string): Note | null {
    const row = this.db
      .prepare(
        'SELECT id, notebook_id, title, body, status, is_pinned, deleted_at, created_at, updated_at FROM notes WHERE id = ?'
      )
      .get(id) as unknown as NoteRow | undefined

    if (!row) return null
    return this.mapNotes([row])[0]
  }

  createNote(input: CreateNoteInput = {}): Note {
    const id = randomUUID()
    const now = Date.now()
    const title = input.title?.trim() || 'Untitled Note'
    const body = input.body ?? ''
    const notebookId = input.notebookId ?? null
    const status: NoteStatus = input.status ?? 'none'

    this.db
      .prepare(
        `
        INSERT INTO notes (id, notebook_id, title, body, status, is_pinned, deleted_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 0, NULL, ?, ?)
        `
      )
      .run(id, notebookId, title, body, status, now, now)

    return {
      id,
      notebookId,
      title,
      body,
      status,
      isPinned: false,
      deletedAt: null,
      tags: [],
      createdAt: now,
      updatedAt: now
    }
  }

  updateNote(id: string, patch: UpdateNoteInput): Note {
    const existing = this.getNote(id)
    if (!existing) {
      throw new Error(`Note not found: ${id}`)
    }

    const nextNotebookId =
      patch.notebookId !== undefined ? patch.notebookId : existing.notebookId
    const nextTitle = patch.title !== undefined ? patch.title : existing.title
    const nextBody = patch.body !== undefined ? patch.body : existing.body
    const nextStatus: NoteStatus =
      patch.status !== undefined ? patch.status : existing.status
    const nextPinned =
      patch.isPinned !== undefined ? (patch.isPinned ? 1 : 0) : existing.isPinned ? 1 : 0
    const now = Date.now()

    this.db
      .prepare(
        `
        UPDATE notes
        SET notebook_id = ?, title = ?, body = ?, status = ?, is_pinned = ?, updated_at = ?
        WHERE id = ?
        `
      )
      .run(nextNotebookId, nextTitle, nextBody, nextStatus, nextPinned, now, id)

    const updated = this.getNote(id)
    if (!updated) {
      throw new Error(`Note not found after update: ${id}`)
    }
    return updated
  }

  duplicateNote(id: string): Note {
    const existing = this.getNote(id)
    if (!existing) {
      throw new Error(`Note not found: ${id}`)
    }

    const copy = this.createNote({
      notebookId: existing.notebookId,
      title: `${existing.title} (Copy)`,
      body: existing.body,
      status: existing.status
    })

    for (const tag of existing.tags) {
      this.addTagToNote(copy.id, tag.name)
    }

    return this.getNote(copy.id)!
  }

  trashNote(id: string): void {
    this.db
      .prepare('UPDATE notes SET deleted_at = ?, is_pinned = 0 WHERE id = ?')
      .run(Date.now(), id)
  }

  restoreNote(id: string): Note {
    const result = this.db
      .prepare('UPDATE notes SET deleted_at = NULL, updated_at = ? WHERE id = ?')
      .run(Date.now(), id)
    if (result.changes === 0) {
      throw new Error(`Note not found: ${id}`)
    }
    return this.getNote(id)!
  }

  deleteNote(id: string): void {
    this.db.prepare('DELETE FROM notes WHERE id = ?').run(id)
    this.cleanupOrphanTags()
  }

  emptyTrash(): void {
    this.db.exec('DELETE FROM notes WHERE deleted_at IS NOT NULL')
    this.cleanupOrphanTags()
  }

  getCounts(): NoteCounts {
    const totals = this.db
      .prepare(
        `
        SELECT
          SUM(CASE WHEN deleted_at IS NULL THEN 1 ELSE 0 END) AS total,
          SUM(CASE WHEN deleted_at IS NULL AND is_pinned = 1 THEN 1 ELSE 0 END) AS pinned,
          SUM(CASE WHEN deleted_at IS NOT NULL THEN 1 ELSE 0 END) AS trashed
        FROM notes
        `
      )
      .get() as unknown as {
      total: number | null
      pinned: number | null
      trashed: number | null
    }

    const statusRows = this.db
      .prepare(
        `
        SELECT status, COUNT(*) AS count
        FROM notes
        WHERE deleted_at IS NULL
        GROUP BY status
        `
      )
      .all() as unknown as { status: NoteStatus; count: number }[]

    const status: Record<NoteStatus, number> = {
      none: 0,
      active: 0,
      on_hold: 0,
      completed: 0,
      dropped: 0
    }
    for (const row of statusRows) {
      if (row.status in status) {
        status[row.status] = row.count
      }
    }

    return {
      total: totals?.total ?? 0,
      pinned: totals?.pinned ?? 0,
      trashed: totals?.trashed ?? 0,
      status
    }
  }

  // ── Tags ───────────────────────────────────────────────────

  listTags(): Tag[] {
    const rows = this.db
      .prepare(
        `
        SELECT t.id, t.name, COUNT(n.id) AS note_count
        FROM tags t
        INNER JOIN note_tags nt ON nt.tag_id = t.id
        INNER JOIN notes n ON n.id = nt.note_id AND n.deleted_at IS NULL
        GROUP BY t.id
        ORDER BY t.name COLLATE NOCASE ASC
        `
      )
      .all() as unknown as TagRow[]

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      noteCount: Number(row.note_count)
    }))
  }

  addTagToNote(noteId: string, rawName: string): Note {
    const name = rawName.trim().toLowerCase().replace(/^#+/, '')
    if (!name) {
      throw new Error('Tag name cannot be empty')
    }
    if (!this.getNote(noteId)) {
      throw new Error(`Note not found: ${noteId}`)
    }

    let tag = this.db
      .prepare('SELECT id, name FROM tags WHERE name = ?')
      .get(name) as { id: string; name: string } | undefined

    if (!tag) {
      const id = randomUUID()
      this.db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(id, name)
      tag = { id, name }
    }

    this.db
      .prepare('INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)')
      .run(noteId, tag.id)

    return this.getNote(noteId)!
  }

  removeTagFromNote(noteId: string, tagId: string): Note {
    if (!this.getNote(noteId)) {
      throw new Error(`Note not found: ${noteId}`)
    }

    this.db
      .prepare('DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?')
      .run(noteId, tagId)

    this.cleanupOrphanTags()
    return this.getNote(noteId)!
  }

  private cleanupOrphanTags(): void {
    this.db.exec(`
      DELETE FROM tags
      WHERE id NOT IN (SELECT DISTINCT tag_id FROM note_tags)
    `)
  }
}
