import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  extractExcerpt,
  formatRelativeTime,
  getChecklistProgress
} from './format.ts'

describe('format utilities', () => {
  it('extracts clean plain-text excerpts from Markdown', () => {
    const md = '# Title\n\nSome **bold** and `code` with [a link](https://example.com).\n\n```ts\nconst x = 1\n```'
    assert.equal(
      extractExcerpt(md, 100),
      'Title Some bold and code with a link. [code]'
    )
    assert.equal(extractExcerpt('   \n  '), 'No additional text')
  })

  it('calculates checklist progress accurately', () => {
    assert.equal(getChecklistProgress('No tasks here'), null)
    const md = '- [x] First\n- [ ] Second\n* [X] Third'
    assert.deepEqual(getChecklistProgress(md), { completed: 2, total: 3 })
  })

  it('formats relative timestamps', () => {
    const now = Date.now()
    assert.equal(formatRelativeTime(now - 5_000), 'Just now')
    assert.equal(formatRelativeTime(now - 5 * 60_000), '5m ago')
    assert.equal(formatRelativeTime(now - 3 * 3_600_000), '3h ago')
    assert.equal(formatRelativeTime(now - 2 * 86_400_000), '2d ago')
  })
})
