import type { NoteStatus } from '../../../shared/types'

export interface TagColor {
  dot: string
  pill: string
}

// QuillMark v2 subtler /10 background + /20 border accent palette
const TAG_PALETTE: TagColor[] = [
  {
    dot: 'bg-[#60A5FA]/90',
    pill: 'bg-[#60A5FA]/10 text-[#60A5FA] border-[#60A5FA]/20'
  },
  {
    dot: 'bg-[#34D399]/90',
    pill: 'bg-[#34D399]/10 text-[#34D399] border-[#34D399]/20'
  },
  {
    dot: 'bg-[#F87171]/90',
    pill: 'bg-[#F87171]/10 text-[#F87171] border-[#F87171]/20'
  },
  {
    dot: 'bg-[#A78BFA]/90',
    pill: 'bg-[#A78BFA]/10 text-[#A78BFA] border-[#A78BFA]/20'
  },
  {
    dot: 'bg-[#FBBF24]/90',
    pill: 'bg-[#FBBF24]/10 text-[#FBBF24] border-[#FBBF24]/20'
  },
  {
    dot: 'bg-[#F472B6]/90',
    pill: 'bg-[#F472B6]/10 text-[#F472B6] border-[#F472B6]/20'
  }
]

export function getTagColor(name: string): TagColor {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return TAG_PALETTE[hash % TAG_PALETTE.length]
}

export const STATUS_ITEMS: { value: NoteStatus; label: string }[] = [
  { value: 'active', label: 'In Progress' },
  { value: 'on_hold', label: 'Paused' },
  { value: 'completed', label: 'Done' },
  { value: 'dropped', label: 'Archived' }
]
