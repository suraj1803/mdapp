export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp
  const seconds = Math.floor(diffMs / 1000)

  if (seconds < 45) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  })
}

export function extractExcerpt(markdown: string, maxLength = 110): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' [code] ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+(\[[ xX]\]\s+)?/gm, '')
    .replace(/[*_~>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!plain) return 'No additional text'
  return plain.length > maxLength ? `${plain.slice(0, maxLength).trimEnd()}…` : plain
}

export function getChecklistProgress(
  markdown: string
): { completed: number; total: number } | null {
  const matches = markdown.match(/^\s*[-*+]\s+\[([ xX])\]/gm)
  if (!matches || matches.length === 0) return null
  let completed = 0
  for (const m of matches) {
    if (/\[[xX]\]/.test(m)) completed++
  }
  return { completed, total: matches.length }
}
