import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'

interface MarkdownPreviewProps {
  content: string
}

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  return (
    <div className="markdown-preview h-full overflow-y-auto p-6 text-[14px] leading-[22px]">
      <div className="max-w-prose">
        {content.trim() ? (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
          >
            {content}
          </ReactMarkdown>
        ) : (
          <p className="text-xs text-[#7C7C86]">Nothing to preview yet.</p>
        )}
      </div>
    </div>
  )
}
