import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'

interface MarkdownPreviewProps {
  content: string
}

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  return (
    <div className="markdown-preview h-full overflow-y-auto px-7 py-5 text-[14.5px] leading-[24px] tracking-[-0.006em]">
      <div className="max-w-prose">
        {content.trim() ? (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
          >
            {content}
          </ReactMarkdown>
        ) : (
          <p className="text-xs text-[#6E6E78]">Nothing to preview yet.</p>
        )}
      </div>
    </div>
  )
}
