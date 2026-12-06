import { useRef, useState, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Check, Copy } from 'lucide-react'

interface MarkdownPreviewProps {
  content: string
  onContentChange?: (nextContent: string) => void
}

function toggleTaskAtLine(markdown: string, lineNumber: number): string {
  const lines = markdown.split('\n')
  const idx = lineNumber - 1
  if (idx < 0 || idx >= lines.length) return markdown

  const line = lines[idx]
  if (/^\s*[-*+]\s+\[ \]/.test(line)) {
    lines[idx] = line.replace(/^(\s*[-*+]\s+)\[ \]/, '$1[x]')
  } else if (/^\s*[-*+]\s+\[[xX]\]/.test(line)) {
    lines[idx] = line.replace(/^(\s*[-*+]\s+)\[[xX]\]/, '$1[ ]')
  }
  return lines.join('\n')
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    const text = preRef.current?.innerText ?? ''
    if (!text) return
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="group/code relative my-4">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="absolute top-2.5 right-2.5 z-10 inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-white/[0.12] bg-[#1a1b22]/90 px-2 text-[11px] font-medium text-[#c8cbd6] opacity-0 backdrop-blur-sm transition-all group-hover/code:opacity-100 hover:border-white/[0.22] hover:bg-[#252732] hover:text-white"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-[#34D399]" />
            <span className="text-[#34D399]">Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3" />
            <span>Copy</span>
          </>
        )}
      </button>
      <pre ref={preRef} className="!my-0">
        {children}
      </pre>
    </div>
  )
}

export function MarkdownPreview({
  content,
  onContentChange
}: MarkdownPreviewProps) {
  return (
    <div className="markdown-preview h-full w-full overflow-y-auto px-7 py-5 text-[16px] leading-[28px] tracking-[-0.006em]">
      {content.trim() ? (
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeHighlight]}
          components={{
            a: ({ href, children, ...props }) => (
              <a
                {...props}
                href={href}
                onClick={(e) => {
                  if (href && /^https?:\/\//i.test(href)) {
                    e.preventDefault()
                    void window.api.openExternal(href)
                  }
                }}
              >
                {children}
              </a>
            ),
            pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
            input: ({ type, checked, node, ...props }) => {
              if (type !== 'checkbox') {
                return <input type={type} {...props} />
              }
              const line = node?.position?.start?.line
              return (
                <input
                  type="checkbox"
                  checked={Boolean(checked)}
                  disabled={!onContentChange || !line}
                  onChange={() => {
                    if (!onContentChange || !line) return
                    const updated = toggleTaskAtLine(content, line)
                    if (updated !== content) {
                      onContentChange(updated)
                    }
                  }}
                  className="cursor-pointer align-middle"
                />
              )
            }
          }}
        >
          {content}
        </ReactMarkdown>
      ) : (
        <p className="text-xs text-[var(--on-surface-subtle)]">
          Nothing to preview yet.
        </p>
      )}
    </div>
  )
}
