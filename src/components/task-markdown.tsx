import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Check, Copy } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function isWhitespaceOnly(children: unknown): boolean {
  if (children == null) return true
  if (typeof children === 'string') return children.trim().length === 0
  if (Array.isArray(children)) return children.every(isWhitespaceOnly)
  return false
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-6 w-6 hover:bg-muted-foreground/20 text-muted-foreground transition-all"
      onClick={handleCopy}
    >
      {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
    </Button>
  )
}

export function TaskMarkdown({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  return (
    <div className={cn('whitespace-normal', className)}>
      <ReactMarkdown
        components={{
          p: ({ children }) => {
            // Avoid rendering empty paragraphs created from whitespace/newlines
            if (isWhitespaceOnly(children)) return null
            return <p className="whitespace-normal">{children}</p>
          },
          // Kept intentionally consistent with the focus page styling
          code({ inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '')
            const codeString = String(children).replace(/\n$/, '')

            return !inline && match ? (
              <div className="rounded-md overflow-hidden my-6 border border-border bg-muted/20 whitespace-normal">
                <div className="bg-muted px-4 py-1.5 text-[10px] font-mono text-muted-foreground border-b border-border flex justify-between items-center">
                  <span>{match[1].toUpperCase()}</span>
                  <CopyButton text={codeString} />
                </div>
                <div className="p-4">
                  <SyntaxHighlighter
                    style={oneDark}
                    language={match[1]}
                    PreTag="div"
                    customStyle={{
                      margin: 0,
                      padding: 0,
                      borderRadius: 0,
                      background: 'transparent',
                      fontSize: '0.9em',
                    }}
                    codeTagProps={{
                      style: {
                        background: 'transparent',
                        padding: 0,
                      },
                    }}
                    {...props}
                  >
                    {codeString}
                  </SyntaxHighlighter>
                </div>
              </div>
            ) : (
              <code
                className={cn(
                  'bg-muted px-1.5 py-0.5 rounded text-cyan-500 font-mono text-[0.9em]',
                  className
                )}
                {...props}
              >
                {children}
              </code>
            )
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}


