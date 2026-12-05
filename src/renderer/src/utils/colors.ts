import type { NoteStatus } from '../../../shared/types'

export interface TagColor {
  dot: string
  pill: string
}

const TAG_PALETTE: TagColor[] = [
  {
    dot: 'bg-[#4f74a8]',
    pill: 'bg-[#2a384d] text-[#9ec2f5]'
  },
  {
    dot: 'bg-[#498a5f]',
    pill: 'bg-[#233a2c] text-[#8fd4a4]'
  },
  {
    dot: 'bg-[#a84f5c]',
    pill: 'bg-[#43252a] text-[#f09ca7]'
  },
  {
    dot: 'bg-[#7b5ea8]',
    pill: 'bg-[#342947] text-[#c5a8f5]'
  },
  {
    dot: 'bg-[#a88249]',
    pill: 'bg-[#423421] text-[#f2cb8a]'
  },
  {
    dot: 'bg-[#4992a8]',
    pill: 'bg-[#203a43] text-[#8ad8f0]'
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
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'dropped', label: 'Dropped' }
]
