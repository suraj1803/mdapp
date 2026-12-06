import { useRef, useState, type ReactNode, type RefObject } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Check, Copy } from 'lucide-react'

interface MarkdownPreviewProps {
  content: string
  onContentChange?: (nextContent: string) => void
  scrollRef?: RefObject<HTMLDivElement | null>
}

function toggleTaskByIndex(markdown: string, targetIndex: number): string {
  const lines = markdown.split('\n')
  let inCodeFence = false
  let current = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inCodeFence = !inCodeFence
      continue
    }
    if (inCodeFence) continue

    const match = line.match(/^(\s*(?:[-*+]|\d+\.)\s+)\[([ xX])\]/)
    if (match) {
      if (current === targetIndex) {
        const next = match[2] === ' ' ? 'x' : ' '
        lines[i] = line.replace(
          /^(\s*(?:[-*+]|\d+\.)\s+)\[[ xX]\]/,
          `$1[${next}]`
        )
        return lines.join('\n')
      }
      current++
    }
  }

  return markdown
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
    <div className="relative my-4">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="absolute top-2 right-2 z-10 inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-white/[0.14] bg-[#1a1b22]/90 px-2 text-[11px] font-medium text-[#c8cbd6] opacity-75 backdrop-blur-sm transition-all hover:border-white/[0.26] hover:bg-[#252732] hover:text-white hover:opacity-100"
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
      <pre ref={preRef} className="!my-0 !pr-20">
        {children}
      </pre>
    </div>
  )
}

export function MarkdownPreview({
  content,
  onContentChange,
  scrollRef
}: MarkdownPreviewProps) {
  const internalRef = useRef<HTMLDivElement>(null)
  const containerRef = scrollRef ?? internalRef

  return (
    <div
      ref={containerRef}
      className="markdown-preview h-full w-full overflow-y-auto px-7 py-5 text-[16px] leading-[28px] tracking-[-0.006em]"
    >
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
            input: ({ type, checked, ...props }) => {
              if (type !== 'checkbox') {
                return <input type={type} {...props} />
              }
              return (
                <input
                  type="checkbox"
                  checked={Boolean(checked)}
                  disabled={!onContentChange}
                  onChange={(e) => {
                    if (!onContentChange || !containerRef.current) return
                    const checkboxes = Array.from(
                      containerRef.current.querySelectorAll<HTMLInputElement>(
                        'input[type="checkbox"]'
                      )
                    )
                    const idx = checkboxes.indexOf(e.currentTarget)
                    if (idx === -1) return
                    const updated = toggleTaskByIndex(content, idx)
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
