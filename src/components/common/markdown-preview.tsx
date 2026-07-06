'use client'

/**
 * Compact markdown renderer for note card previews.
 * Uses react-markdown with minimal styling — just enough to show
 * headings, lists, bold/italic in the truncated card view.
 */

import ReactMarkdown from 'react-markdown'
import { cn } from '@/lib/utils'

export function MarkdownPreview({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn('text-xs text-muted-foreground leading-relaxed', className)}>
      <ReactMarkdown
        components={{
          h1: ({ children }) => <div className="font-semibold text-foreground text-sm mb-0.5">{children}</div>,
          h2: ({ children }) => <div className="font-semibold text-foreground text-sm mb-0.5">{children}</div>,
          h3: ({ children }) => <div className="font-medium text-foreground mb-0.5">{children}</div>,
          p: ({ children }) => <span>{children} </span>,
          li: ({ children }) => <span>• {children} </span>,
          strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
          em: ({ children }) => <em>{children}</em>,
          code: ({ children }) => <code className="px-0.5 rounded bg-muted text-foreground text-[10px]">{children}</code>,
          blockquote: ({ children }) => <span className="border-l-2 border-border pl-1">{children}</span>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
