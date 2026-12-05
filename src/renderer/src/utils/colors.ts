import type { NoteStatus } from '../../../shared/types'

export interface TagColor {
  dot: string
  pill: string
}

// QuillMark Stitch accent palette
const TAG_PALETTE: TagColor[] = [
  {
    dot: 'bg-[#60A5FA]',
    pill: 'bg-[#60A5FA]/15 text-[#60A5FA] border-[#60A5FA]/30'
  },
  {
    dot: 'bg-[#34D399]',
    pill: 'bg-[#34D399]/15 text-[#34D399] border-[#34D399]/30'
  },
  {
    dot: 'bg-[#F87171]',
    pill: 'bg-[#F87171]/15 text-[#F87171] border-[#F87171]/30'
  },
  {
    dot: 'bg-[#A78BFA]',
    pill: 'bg-[#A78BFA]/15 text-[#A78BFA] border-[#A78BFA]/30'
  },
  {
    dot: 'bg-[#FBBF24]',
    pill: 'bg-[#FBBF24]/15 text-[#FBBF24] border-[#FBBF24]/30'
  },
  {
    dot: 'bg-[#F472B6]',
    pill: 'bg-[#F472B6]/15 text-[#F472B6] border-[#F472B6]/30'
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
