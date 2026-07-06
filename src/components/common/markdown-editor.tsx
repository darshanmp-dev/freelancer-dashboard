'use client'

/**
 * Markdown editor with formatting toolbar + Preview/Edit tabs.
 *
 * Features:
 *   - **Toggle formatting**: applying bold to already-bold text removes
 *     the bold markers (same for italic, code, headings, lists, quote).
 *   - **Undo/Redo**: Ctrl+Z / Cmd+Z undoes, Ctrl+Shift+Z / Cmd+Shift+Z
 *     (or Ctrl+Y) redoes. Uses a custom history stack because the
 *     textarea's native undo doesn't play well with programmatic edits.
 *   - **Preview/Edit tabs**: default tab is "Preview" (renders the
 *     markdown), "Edit" tab shows the toolbar + textarea.
 *
 * SRP: owns textarea + toolbar + history + tabs. Does NOT own
 * persistence — parent handles save.
 */

import * as React from 'react'
import ReactMarkdown from 'react-markdown'
import {
  Bold, Italic, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code, Eye, Pencil,
} from 'lucide-react'
import { cn } from '@/lib/utils'

export interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  /** Which tab to show initially. Defaults to 'preview'. */
  defaultTab?: 'preview' | 'edit'
}

export function MarkdownEditor({ value, onChange, placeholder, className, defaultTab = 'preview' }: MarkdownEditorProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const [activeTab, setActiveTab] = React.useState<'preview' | 'edit'>(defaultTab)

  // ---------- Undo / Redo history ----------
  const historyRef = React.useRef<string[]>([value])
  const historyIndexRef = React.useRef<number>(0)

  /**
   * Sync history when value changes EXTERNALLY (e.g. after save, or when
   * switching notes). Without this, the history would be stuck at the
   * pre-save value and undo would revert saved changes.
   */
  React.useEffect(() => {
    const history = historyRef.current
    const index = historyIndexRef.current
    // If the external value doesn't match our current history top,
    // reset the history to start from the new value.
    if (history[index] !== value) {
      historyRef.current = [value]
      historyIndexRef.current = 0
    }
  }, [value])

  /** Push a new value onto the history stack (called on every change). */
  const pushHistory = React.useCallback((newValue: string) => {
    const history = historyRef.current
    const index = historyIndexRef.current
    // Don't push if identical to current top
    if (history[index] === newValue) return
    // Truncate any redo entries
    const newHistory = history.slice(0, index + 1)
    newHistory.push(newValue)
    // Cap history at 100 entries
    if (newHistory.length > 100) newHistory.shift()
    historyRef.current = newHistory
    historyIndexRef.current = newHistory.length - 1
  }, [])

  const undo = React.useCallback(() => {
    const index = historyIndexRef.current
    if (index > 0) {
      historyIndexRef.current = index - 1
      onChange(historyRef.current[index - 1])
    }
  }, [onChange])

  const redo = React.useCallback(() => {
    const history = historyRef.current
    const index = historyIndexRef.current
    if (index < history.length - 1) {
      historyIndexRef.current = index + 1
      onChange(history[index + 1])
    }
  }, [onChange])

  // ---------- Change handler with history ----------
  const handleChange = React.useCallback((newValue: string) => {
    pushHistory(newValue)
    onChange(newValue)
  }, [onChange, pushHistory])

  // ---------- Keyboard shortcuts (undo/redo) ----------
  // Attach a NATIVE capture-phase listener so we can intercept Ctrl+Z
  // BEFORE the browser's built-in textarea undo runs. React's synthetic
  // event handler runs too late for preventDefault to block native undo.
  React.useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    const nativeHandler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        undo()
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault()
        e.stopPropagation()
        redo()
      }
    }
    ta.addEventListener('keydown', nativeHandler, true) // capture phase
    return () => ta.removeEventListener('keydown', nativeHandler, true)
  }, [undo, redo])

  // ---------- Toggle helpers ----------

  /**
   * Toggle inline wrapping (bold, italic, code).
   * If the selection is already wrapped with the markers, remove them.
   * Otherwise, wrap the selection.
   */
  const toggleInline = React.useCallback((prefix: string, placeholderText = 'text') => {
    const ta = textareaRef.current
    if (!ta) return
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const selected = value.substring(start, end) || placeholderText

    // Check if already wrapped
    const before = value.substring(Math.max(0, start - prefix.length), start)
    const after = value.substring(end, end + prefix.length)
    if (before === prefix && after === prefix) {
      // Unwrap: remove the markers
      const newValue = value.substring(0, start - prefix.length) + selected + value.substring(end + prefix.length)
      handleChange(newValue)
      requestAnimationFrame(() => {
        ta.focus()
        ta.setSelectionRange(start - prefix.length, start - prefix.length + selected.length)
      })
      return
    }
    // Wrap
    const newValue = value.substring(0, start) + prefix + selected + prefix + value.substring(end)
    handleChange(newValue)
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(start + prefix.length, start + prefix.length + selected.length)
    })
  }, [value, handleChange])

  /**
   * Toggle line-prefix formatting (headings, lists, quote).
   * If the line(s) already start with the prefix, remove it.
   * Otherwise, add it.
   */
  const toggleLinePrefix = React.useCallback((prefix: string) => {
    const ta = textareaRef.current
    if (!ta) return
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    const lineEnd = value.indexOf('\n', end)
    const expandedEnd = lineEnd === -1 ? value.length : lineEnd
    const block = value.substring(lineStart, expandedEnd)
    const lines = block.split('\n')

    // Check if ALL lines already have the prefix
    const allHavePrefix = lines.every((line, i) => {
      const p = prefix === '1. ' ? `${i + 1}. ` : prefix
      return line.startsWith(p)
    })

    let newBlock: string
    if (allHavePrefix) {
      // Remove prefix from all lines
      newBlock = lines.map((line, i) => {
        const p = prefix === '1. ' ? `${i + 1}. ` : prefix
        return line.substring(p.length)
      }).join('\n')
    } else {
      // Add prefix to all lines
      newBlock = lines.map((line, i) => {
        if (prefix === '1. ') return `${i + 1}. ${line}`
        return `${prefix}${line}`
      }).join('\n')
    }

    const newValue = value.substring(0, lineStart) + newBlock + value.substring(expandedEnd)
    handleChange(newValue)
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(lineStart, lineStart + newBlock.length)
    })
  }, [value, handleChange])

  return (
    <div className={cn('flex flex-col flex-1 min-h-0', className)}>
      {/* Tabs: Preview / Edit */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={cn(
              'flex items-center gap-1.5 px-3 h-7 text-xs font-medium rounded-md transition-colors',
              activeTab === 'preview' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Eye className="size-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('edit')
              requestAnimationFrame(() => textareaRef.current?.focus())
            }}
            className={cn(
              'flex items-center gap-1.5 px-3 h-7 text-xs font-medium rounded-md transition-colors',
              activeTab === 'edit' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Pencil className="size-3.5" />
            Edit
          </button>
        </div>
        {activeTab === 'edit' && (
          <span className="text-[10px] text-muted-foreground">
            ⌘Z undo · ⌘⇧Z redo
          </span>
        )}
      </div>

      {activeTab === 'preview' ? (
        /* Preview tab — render the markdown */
        <div className="flex-1 overflow-y-auto text-sm leading-relaxed text-pretty min-h-0 pr-1">
          {value ? (
            <ReactMarkdown
              components={{
                h1: ({ children }) => <h1 className="text-xl font-bold mb-2 mt-3">{children}</h1>,
                h2: ({ children }) => <h2 className="text-lg font-bold mb-2 mt-3">{children}</h2>,
                h3: ({ children }) => <h3 className="text-base font-semibold mb-1 mt-2">{children}</h3>,
                p: ({ children }) => <p className="mb-2">{children}</p>,
                ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-0.5">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-0.5">{children}</ol>,
                li: ({ children }) => <li>{children}</li>,
                strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                em: ({ children }) => <em>{children}</em>,
                code: ({ children }) => <code className="px-1 py-0.5 rounded bg-muted text-foreground text-xs font-mono">{children}</code>,
                blockquote: ({ children }) => <blockquote className="border-l-2 border-border pl-3 italic text-muted-foreground mb-2">{children}</blockquote>,
              }}
            >
              {value}
            </ReactMarkdown>
          ) : (
            <p className="text-muted-foreground italic">Nothing to preview yet. Switch to Edit to start writing.</p>
          )}
        </div>
      ) : (
        /* Edit tab — toolbar + textarea */
        <>
          {/* Formatting toolbar */}
          <div className="flex items-center gap-0.5 pb-2 mb-2 border-b border-border flex-wrap">
            <ToolbarButton icon={Heading1} label="Heading 1" onClick={() => toggleLinePrefix('# ')} />
            <ToolbarButton icon={Heading2} label="Heading 2" onClick={() => toggleLinePrefix('## ')} />
            <ToolbarButton icon={Heading3} label="Heading 3" onClick={() => toggleLinePrefix('### ')} />
            <ToolbarButton icon={Bold} label="Bold" onClick={() => toggleInline('**', 'bold')} />
            <ToolbarButton icon={Italic} label="Italic" onClick={() => toggleInline('*', 'italic')} />
            <ToolbarButton icon={List} label="Bullet list" onClick={() => toggleLinePrefix('- ')} />
            <ToolbarButton icon={ListOrdered} label="Numbered list" onClick={() => toggleLinePrefix('1. ')} />
            <ToolbarButton icon={Quote} label="Quote" onClick={() => toggleLinePrefix('> ')} />
            <ToolbarButton icon={Code} label="Inline code" onClick={() => toggleInline('`', 'code')} />
          </div>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            className="flex-1 w-full bg-transparent text-sm outline-none resize-none leading-relaxed text-pretty min-h-0 font-mono"
            placeholder={placeholder || 'Start writing... (markdown supported)'}
          />
        </>
      )}
    </div>
  )
}

function ToolbarButton({
  icon: Icon, label, onClick,
}: {
  icon: typeof Bold
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="size-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
      aria-label={label}
      title={label}
    >
      <Icon className="size-4" />
    </button>
  )
}
