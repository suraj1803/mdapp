import type { NoteStatus } from '../../../shared/types'

export interface TagColor {
  dot: string
  pill: string
}

// Uniform monochrome capsule style driven by theme CSS variables
const MONOCHROME_TAG: TagColor = {
  dot: 'border border-[var(--border-pill)] bg-[var(--surface-pill)]',
  pill: 'border-[var(--border-pill)] bg-[var(--surface-pill)] text-[var(--on-pill)]'
}

export function getTagColor(_name: string): TagColor {
  return MONOCHROME_TAG
}

export const STATUS_ITEMS: { value: NoteStatus; label: string }[] = [
  { value: 'active', label: 'In Progress' },
  { value: 'on_hold', label: 'Paused' },
  { value: 'completed', label: 'Done' },
  { value: 'dropped', label: 'Archived' }
]
