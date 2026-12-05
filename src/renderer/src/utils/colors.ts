import type { NoteStatus } from '../../../shared/types'

export interface TagColor {
  dot: string
  pill: string
}

const TAG_PALETTE: TagColor[] = [
  {
    dot: 'bg-sky-400',
    pill: 'border-sky-500/20 bg-sky-500/10 text-sky-300'
  },
  {
    dot: 'bg-emerald-400',
    pill: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
  },
  {
    dot: 'bg-rose-400',
    pill: 'border-rose-500/20 bg-rose-500/10 text-rose-300'
  },
  {
    dot: 'bg-violet-400',
    pill: 'border-violet-500/20 bg-violet-500/10 text-violet-300'
  },
  {
    dot: 'bg-amber-400',
    pill: 'border-amber-500/20 bg-amber-500/10 text-amber-300'
  },
  {
    dot: 'bg-cyan-400',
    pill: 'border-cyan-500/20 bg-cyan-500/10 text-cyan-300'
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
