import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Clock, FileEdit } from 'lucide-react'

interface MarkdownPreviewProps {
  content: string
  createdAt?: number
  updatedAt?: number
  showMeta?: boolean
}

function formatTimestamp(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export function MarkdownPreview({
  content,
  createdAt,
  updatedAt,
  showMeta = false
}: MarkdownPreviewProps) {
  return (
    <div className="markdown-preview h-full overflow-y-auto px-6 py-4 text-[14.5px] leading-7">
      {showMeta && createdAt !== undefined && updatedAt !== undefined && (
        <div className="mb-5 flex flex-wrap items-center gap-6 rounded-lg border border-[#25272e] bg-[#17181c] px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <Clock className="h-3.5 w-3.5 text-[#8a8e99]" />
            <div>
              <div className="text-[9.5px] font-medium tracking-wider text-[#6e727c] uppercase">
                CREATED AT
              </div>
              <div className="font-mono text-[12px] text-[#d4d7df]">
                {formatTimestamp(createdAt)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <FileEdit className="h-3.5 w-3.5 text-[#8a8e99]" />
            <div>
              <div className="text-[9.5px] font-medium tracking-wider text-[#6e727c] uppercase">
                UPDATED AT
              </div>
              <div className="font-mono text-[12px] text-[#d4d7df]">
                {formatTimestamp(updatedAt)}
              </div>
            </div>
          </div>
        </div>
      )}

      {content.trim() ? (
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeHighlight]}
        >
          {content}
        </ReactMarkdown>
      ) : (
        <p className="text-xs text-[#5d6069]">Nothing to preview yet.</p>
      )}
    </div>
  )
}
