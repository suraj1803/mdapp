import {
  isValidElement,
  memo,
  useRef,
  useState,
  type ReactNode,
  type RefObject
} from 'react'
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { Check, Copy } from 'lucide-react'

interface MarkdownPreviewProps {
  content: string
  onContentChange?: (nextContent: string) => void
  scrollRef?: RefObject<HTMLDivElement | null>
}

export function toggleTaskByIndex(markdown: string, targetIndex: number): string {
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

function detectCodeLanguage(children?: ReactNode): string {
  if (isValidElement<{ className?: string }>(children)) {
    const cls = children.props.className ?? ''
    const match = cls.match(/language-([\w-]+)/)
    if (match?.[1]) return match[1]
  }
  return 'code'
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState(false)
  const language = detectCodeLanguage(children)

  async function handleCopy() {
    const text = preRef.current?.innerText ?? ''
    if (!text) return
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-code)]">
      <div className="flex h-8 items-center justify-between border-b border-white/[0.06] bg-[var(--surface-code-header)] px-3.5 select-none">
        <span className="font-mono text-[11px] font-medium tracking-wide text-[#9498a6] lowercase">
          {language}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex h-6 cursor-pointer items-center gap-1 rounded px-1.5 text-[11px] font-medium text-[#b5b9c7] transition-colors hover:bg-white/[0.07] hover:text-white"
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
      </div>
      <pre ref={preRef} className="!my-0">
        {children}
      </pre>
    </div>
  )
}

export const MarkdownPreview = memo(function MarkdownPreview({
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
          urlTransform={(url) =>
            url.startsWith('quillmark-asset://')
              ? url
              : defaultUrlTransform(url)
          }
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
        <p className="text-[12.5px] text-[var(--on-surface-subtle)] italic select-none">
          Nothing to preview yet — start writing Markdown in the editor.
        </p>
      )}
    </div>
  )
})
