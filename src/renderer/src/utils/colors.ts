import type { NoteStatus } from '../../../shared/types'

export interface TagColor {
  dot: string
  pill: string
}

// Uniform monochrome capsule style for all tags
const MONOCHROME_TAG: TagColor = {
  dot: 'border border-[#5E616E] bg-[#25272F]',
  pill: 'border-[#363842] bg-[#1E1F24] text-[#B8BCC8]'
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
