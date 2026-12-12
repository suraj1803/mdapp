import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { NotesDatabase } from './db.ts'

describe('NotesDatabase (node:sqlite)', () => {
  let db: NotesDatabase

  beforeEach(() => {
    db = new NotesDatabase(':memory:', { seed: false })
  })

  afterEach(() => {
    db.close()
  })

  it('seeds a Getting Started notebook and welcome note when seed is enabled', () => {
    const seeded = new NotesDatabase(':memory:', { seed: true })
    try {
      const notebooks = seeded.listNotebooks()
      const notes = seeded.listNotes()
      const tags = seeded.listTags()

      assert.equal(notebooks.length, 1)
      assert.equal(notebooks[0].name, 'Getting Started')
      assert.equal(notebooks[0].noteCount, 1)
      assert.equal(notes.length, 1)
      assert.equal(notes[0].title, 'Welcome to mdapp')
      assert.equal(notes[0].isPinned, true)
      assert.deepEqual(
        tags.map((t) => t.name),
        ['electron', 'welcome']
      )
    } finally {
      seeded.close()
    }
  })

  it('supports notebook CRUD and unassigns notes on notebook delete', () => {
    const nb = db.createNotebook('Work')
    const note = db.createNote({ notebookId: nb.id, title: 'Sprint Plan' })

    const renamed = db.renameNotebook(nb.id, 'Engineering')
    assert.equal(renamed.name, 'Engineering')
    assert.equal(renamed.noteCount, 1)

    db.deleteNotebook(nb.id)
    assert.equal(db.listNotebooks().length, 0)

    const fetched = db.getNote(note.id)
    assert.ok(fetched)
    assert.equal(fetched.notebookId, null)
  })

  it('supports note CRUD, pinning sort order, and search filtering', () => {
    const nb = db.createNotebook('Notes')
    const n1 = db.createNote({
      notebookId: nb.id,
      title: 'Electron IPC',
      body: 'Use contextBridge and ipcMain.handle'
    })
    const n2 = db.createNote({
      notebookId: nb.id,
      title: 'React Hooks',
      body: 'useState and useEffect basics'
    })

    // Pin n1 so it sorts first even if n2 is updated later
    db.updateNote(n1.id, { isPinned: true })
    db.updateNote(n2.id, { body: 'useState, useEffect, useMemo' })

    const all = db.listNotes()
    assert.equal(all[0].id, n1.id)
    assert.equal(all[1].id, n2.id)

    const pinnedOnly = db.listNotes({ pinnedOnly: true })
    assert.equal(pinnedOnly.length, 1)
    assert.equal(pinnedOnly[0].id, n1.id)

    const searchRes = db.listNotes({ search: 'contextBridge' })
    assert.equal(searchRes.length, 1)
    assert.equal(searchRes[0].id, n1.id)

    db.updateNote(n1.id, { status: 'active' })
    const activeOnly = db.listNotes({ status: 'active' })
    assert.equal(activeOnly.length, 1)
    assert.equal(activeOnly[0].id, n1.id)

    db.deleteNote(n1.id)
    assert.equal(db.getNote(n1.id), null)
    assert.equal(db.listNotes().length, 1)
  })

  it('attaches, filters, removes, and cleans up orphan tags', () => {
    const note = db.createNote({ title: 'Tagged Note' })
    const withTag = db.addTagToNote(note.id, '#SQLite ')

    assert.equal(withTag.tags.length, 1)
    assert.equal(withTag.tags[0].name, 'sqlite')

    const tagId = withTag.tags[0].id
    const filtered = db.listNotes({ tagId })
    assert.equal(filtered.length, 1)
    assert.equal(filtered[0].id, note.id)

    const afterRemove = db.removeTagFromNote(note.id, tagId)
    assert.equal(afterRemove.tags.length, 0)
    assert.equal(db.listTags().length, 0)
  })

  it('supports soft-delete to Trash, Restore, and Empty Trash', () => {
    const nb = db.createNotebook('Drafts')
    const n1 = db.createNote({ notebookId: nb.id, title: 'Keep Me' })
    const n2 = db.createNote({ notebookId: nb.id, title: 'Trash Me' })
    db.addTagToNote(n2.id, 'temp')

    db.trashNote(n2.id)

    assert.equal(db.listNotes().length, 1)
    assert.equal(db.listNotes({ trashedOnly: true }).length, 1)
    assert.equal(db.listNotebooks()[0].noteCount, 1)
    assert.equal(db.listTags().length, 0)

    const restored = db.restoreNote(n2.id)
    assert.equal(restored.deletedAt, null)
    assert.equal(db.listNotes().length, 2)
    assert.equal(db.listTags().length, 1)

    db.trashNote(n2.id)
    db.emptyTrash()
    assert.equal(db.listNotes({ trashedOnly: true }).length, 0)
    assert.equal(db.getNote(n2.id), null)
    assert.equal(db.listNotes().length, 1)
    assert.equal(db.listNotes()[0].id, n1.id)

    db.addTagToNote(n1.id, 'important')
    const copy = db.duplicateNote(n1.id)
    assert.equal(copy.title, 'Keep Me (Copy)')
    assert.equal(copy.notebookId, nb.id)
    assert.deepEqual(
      copy.tags.map((t) => t.name),
      ['important']
    )
  })

  it('computes accurate sidebar counts via getCounts()', () => {
    const n1 = db.createNote({ title: 'Active Note', status: 'active' })
    const n2 = db.createNote({ title: 'Done Note', status: 'completed' })
    const n3 = db.createNote({ title: 'Trashed Note', status: 'on_hold' })
    db.updateNote(n1.id, { isPinned: true })
    db.trashNote(n3.id)

    const counts = db.getCounts()
    assert.equal(counts.total, 2)
    assert.equal(counts.pinned, 1)
    assert.equal(counts.trashed, 1)
    assert.equal(counts.status.active, 1)
    assert.equal(counts.status.completed, 1)
    assert.equal(counts.status.on_hold, 0)
    assert.equal(counts.status.none, 0)
    assert.equal(n2.status, 'completed')
  })
})
