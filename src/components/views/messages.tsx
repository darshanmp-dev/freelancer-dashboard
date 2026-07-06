'use client'

/**
 * Messages view — user-to-user messaging via conversations + directMessages.
 *
 * Architecture (SHARED model):
 *   - Conversations store: ONE row per participant-pair (deterministic
 *     id `conv_<a>_<b>` sorted). Both participants read and write the
 *     same row. There is no ownerId on conversations.
 *   - DirectMessages store: ONE row per message, no ownerId.
 *     `senderId` tells you who wrote it. Both participants read the
 *     same rows.
 *   - `unreadCounts` on Conversation is a per-participant map so each
 *     user sees their own unread count.
 *   - Notifications store: when A sends a message to B, a
 *     NotificationItem is created with ownerId = B so B's bell rings.
 *
 * Cross-tab real-time sync is handled by the BroadcastChannel layer
 * in use-repository.ts — every write announces to other tabs, which
 * re-read from IndexedDB and re-render.
 */

import * as React from 'react'
import { createPortal } from 'react-dom'
import { repos } from '@/lib/db'
import { useCollection } from '@/hooks/use-repository'
import { useConfirm } from '@/hooks/use-confirm'
import { useDatabase } from '@/components/providers/database-provider'
import { useAuth } from '@/lib/auth-store'
import { useIsMobile } from '@/hooks/use-mobile'
import type { Conversation, DirectMessage, NotificationItem, User } from '@/lib/types'
import {
  PageHeader, ColorAvatar, EmptyState,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover'
import {
  MessageSquare, Plus, Search, Send, Paperclip,
  Phone, Video, Smile, ArrowLeft, Trash2, UserPlus, ChevronDown, X,
} from 'lucide-react'
import { cn, relativeDate } from '@/lib/utils'
import { toast } from 'sonner'
import type { NewEntity } from '@/lib/db/repository'

// A curated set of common emojis for the picker. Kept small so the
// popover stays compact and fast to render. Grouped visually by mood.
const EMOJI_SETS = [
  // Faces — positive
  '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
  '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
  '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜',
  '🤪', '🤨', '🧐', '🤓', '😎', '🥸', '🤩', '🥳',
  // Faces — neutral / negative
  '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️',
  '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤',
  '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱',
  '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫',
  // Gestures & hearts
  '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙',
  '👈', '👉', '👆', '👇', '☝️', '✋', '🤚', '👋',
  '🙏', '💪', '🔥', '✨', '🎉', '🎊', '🎈', '🎁',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
  '💯', '✅', '❌', '⭐', '🌟', '💫', '💥', '💦',
]

export function MessagesView() {
  const { status } = useDatabase()
  const authUser = useAuth((s) => s.user)
  const userId = authUser?.id ?? ''
  const isMobile = useIsMobile()

  // Conversations are SHARED — we use the raw (unfiltered) hook and
  // filter by participation below. Both participants see the same row.
  const {
    items: allConversations,
    loading,
    update,
    remove,
    create,
  } = useCollection<Conversation>(repos.conversations)

  // Direct messages are SHARED — raw hook, filtered by conversationId.
  // We pull `create` / `remove` from the reactive hook so the in-memory
  // RepositoryCache updates and any mounted subscriber re-renders
  // immediately. Calling `repos.directMessages.*` directly bypasses
  // the cache and the change won't show up until a manual refresh.
  const {
    items: allMessages,
    create: createMessage,
    remove: removeMessage,
  } = useCollection<DirectMessage>(repos.directMessages)

  // Notifications hook — used to push a notification to the recipient
  // when a new message arrives. Reactive so the topbar bell updates
  // instantly in the recipient's tab.
  const { create: createNotification } = useCollection<NotificationItem>(repos.notifications)

  const { confirm, dialog: confirmDialog } = useConfirm()

  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState('')
  const [search, setSearch] = React.useState('')
  const [showUserSearch, setShowUserSearch] = React.useState(false)
  const [userSearchQuery, setUserSearchQuery] = React.useState('')
  const [searchedUsers, setSearchedUsers] = React.useState<User[]>([])
  const [searching, setSearching] = React.useState(false)
  const [emojiPickerOpen, setEmojiPickerOpen] = React.useState(false)

  // Filter to conversations the current user participates in.
  const conversations = React.useMemo(
    () => allConversations.filter((c) => c.participantIds.includes(userId)),
    [allConversations, userId]
  )

  // Helper: read the current user's unread count for a conversation.
  const unreadFor = (conv: Conversation) => conv.unreadCounts?.[userId] ?? 0

  // Filter conversations by search
  const filtered = conversations.filter((c) => {
    const otherName = c.participantNames.find((n) => n !== authUser?.name) || ''
    return otherName.toLowerCase().includes(search.toLowerCase())
  })

  const selected = conversations.find((c) => c.id === selectedId)

  // Messages for the selected conversation
  const selectedMessages = React.useMemo(
    () => allMessages
      .filter((m) => m.conversationId === selectedId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [allMessages, selectedId]
  )

  // NOTE: real-time message toasts are handled globally by the
  // Topbar, which watches the notifications store for new
  // `type === 'message'` notifications. We intentionally do NOT
  // duplicate that here — having two toast sources for the same
  // event was what caused the page to flood and crash.

  // Scroll-to-bottom button state.
  //
  // We track whether the user is near the bottom of the message list.
  // When they scroll up (away from the bottom), we show a floating
  // "scroll to bottom" button on the side so they can jump back to
  // the latest message. When they're already at the bottom, the
  // button hides so it doesn't obscure the latest message.
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const [showScrollToBottom, setShowScrollToBottom] = React.useState(false)
  const isNearBottom = React.useRef(true)

  const handleScroll = React.useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    // Threshold: within 80px of the bottom counts as "at the bottom".
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    isNearBottom.current = atBottom
    setShowScrollToBottom(!atBottom)
  }, [])

  const scrollToBottom = React.useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior })
    isNearBottom.current = true
    setShowScrollToBottom(false)
  }, [])

  // When a new conversation is selected, jump straight to the bottom
  // instantly (no animation — feels more like "opening" a thread).
  React.useEffect(() => {
    if (selectedId) {
      // Defer one tick so the new messages render first.
      requestAnimationFrame(() => scrollToBottom('auto'))
    }
  }, [selectedId, scrollToBottom])

  // When new messages arrive AND the user is already at the bottom,
  // keep them pinned to the bottom so the latest message stays in
  // view. If they've scrolled up, don't yank them down — that's rude.
  React.useEffect(() => {
    if (isNearBottom.current) {
      requestAnimationFrame(() => scrollToBottom('auto'))
    }
  }, [selectedMessages, scrollToBottom])

  // Search users
  const handleUserSearch = async (query: string) => {
    setUserSearchQuery(query)
    if (!query.trim() || !userId) {
      setSearchedUsers([])
      return
    }
    setSearching(true)
    try {
      const all = await repos.users.list()
      const q = query.toLowerCase().trim()
      setSearchedUsers(all.filter((u) =>
        u.id !== userId &&
        (u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q))
      ))
    } finally {
      setSearching(false)
    }
  }

  // Start or open a conversation with a user.
  //
  // Conversations are SHARED: there is exactly one row per
  // participant-pair with a deterministic id. If the row already
  // exists (because the other participant started it), we just open
  // it — we never duplicate.
  const startConversation = async (otherUser: User) => {
    if (!userId || !authUser) return

    // Check if conversation already exists in the local cache
    const existing = conversations.find((c) =>
      c.participantIds.includes(otherUser.id) && c.participantIds.includes(userId)
    )
    if (existing) {
      setSelectedId(existing.id)
      setShowUserSearch(false)
      setUserSearchQuery('')
      return
    }

    // Create new shared conversation. Deterministic id means both
    // participants compute the same key — whoever creates first wins,
    // the other side's create will throw a ConstraintError and we
    // fall through to reading the existing row from IDB.
    const convId = `conv_${[userId, otherUser.id].sort().join('_')}`
    const now = new Date().toISOString()
    const newConv: NewEntity<Conversation> = {
      id: convId,
      participantIds: [userId, otherUser.id],
      participantNames: [authUser.name || '', otherUser.fullName],
      participantAvatars: [authUser.color || '', otherUser.avatar],
      lastMessage: '',
      lastMessageTime: now,
      unreadCounts: { [userId]: 0, [otherUser.id]: 0 },
    }
    try {
      const created = await create(newConv)
      setSelectedId(created.id)
    } catch {
      // Already exists (other participant created it first). Find it.
      let found = conversations.find(
        (c) => c.participantIds.includes(otherUser.id) && c.participantIds.includes(userId)
      )
      if (!found) {
        // Fallback: read straight from IDB if the cache hasn't
        // populated yet (rare — only on first mount).
        const all = await repos.conversations.list()
        found = all.find((c) => c.id === convId)
      }
      if (found) setSelectedId(found.id)
    }
    setShowUserSearch(false)
    setUserSearchQuery('')
    toast.success(`Started conversation with ${otherUser.fullName}`)
  }

  // Insert an emoji at the end of the current draft. We append rather
  // than tracking cursor position to keep the implementation simple —
  // matches the behavior of most mobile messengers.
  const insertEmoji = (emoji: string) => {
    setDraft((prev) => prev + emoji)
    setEmojiPickerOpen(false)
  }

  const sendMessage = async () => {
    if (!draft.trim() || !selected || !userId || !authUser) return
    const now = new Date().toISOString()
    const text = draft.trim()

    // Find the OTHER participant — they'll get an unread bump + a
    // notification. The conversation row is shared, so this single
    // update is visible to both participants.
    const otherIdx = selected.participantIds.indexOf(userId) === 0 ? 1 : 0
    const otherId = selected.participantIds[otherIdx]
    const otherName = selected.participantNames[otherIdx] || 'Someone'

    // 1. Create the shared message row (no ownerId).
    const newMsg: NewEntity<DirectMessage> = {
      conversationId: selected.id,
      senderId: userId,
      senderName: authUser.name,
      text,
      read: false,
    }
    await createMessage(newMsg)

    // 2. Update the shared conversation row. Both participants see
    //    the new lastMessage preview. The sender's own unread count
    //    stays at 0; the recipient's is incremented.
    const nextUnreadCounts: Record<string, number> = { ...(selected.unreadCounts ?? {}) }
    nextUnreadCounts[userId] = 0
    if (otherId) nextUnreadCounts[otherId] = (nextUnreadCounts[otherId] ?? 0) + 1
    await update(selected.id, {
      lastMessage: text,
      lastMessageTime: now,
      unreadCounts: nextUnreadCounts,
    })

    // 3. Create a notification for the recipient so their bell rings.
    //    ownerId = recipient makes it show up only in their bell
    //    (the topbar bell is owner-filtered).
    const notif: NewEntity<NotificationItem> = {
      ownerId: otherId,
      type: 'message',
      title: `New message from ${authUser.name}`,
      description: text.length > 80 ? `${text.slice(0, 80)}…` : text,
      time: '0m',
      read: false,
      action: 'View',
    }
    await createNotification(notif)

    setDraft('')

    // Subtle hint to the sender that the recipient has been notified.
    // We intentionally don't use a toast here — the message appearing
    // in the thread IS the feedback. The recipient gets a toast in
    // their own tab via the notification effect (see below).
    void otherName
  }

  // Reset ONLY the current user's unread count for a conversation.
  // The other participant's count is untouched.
  const markRead = async (conv: Conversation) => {
    if (unreadFor(conv) > 0) {
      const nextUnreadCounts: Record<string, number> = { ...(conv.unreadCounts ?? {}) }
      nextUnreadCounts[userId] = 0
      await update(conv.id, { unreadCounts: nextUnreadCounts })
    }
  }

  const handleDelete = (conv: Conversation) => {
    confirm({
      title: 'Delete conversation?',
      description: `Your conversation with ${conv.participantNames.find((n) => n !== authUser?.name)} will be permanently removed.`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        // Delete all messages in this conversation via the reactive
        // cache so the thread view empties immediately.
        const msgs = allMessages.filter((m) => m.conversationId === conv.id)
        await Promise.all(msgs.map((m) => removeMessage(m.id)))
        await remove(conv.id)
        if (selectedId === conv.id) setSelectedId(null)
        toast.success('Conversation deleted')
      },
    })
  }

  // Get the "other" participant info
  const getOtherParticipant = (conv: Conversation) => {
    const idx = conv.participantIds.indexOf(userId)
    const otherIdx = idx === 0 ? 1 : 0
    return {
      name: conv.participantNames[otherIdx] || 'Unknown',
      avatar: conv.participantAvatars[otherIdx] || 'oklch(0.5 0.005 90)',
      initials: (conv.participantNames[otherIdx] || '?').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase(),
    }
  }

  // The thread UI is shared between the desktop split-pane and the
  // mobile full-screen overlay. We inline it as a function so both
  // surfaces stay perfectly in sync.
  const renderThread = (isMobile: boolean) => {
    if (!selected) return null
    const other = getOtherParticipant(selected)
    return (
      <div className="flex flex-col h-full min-h-0 bg-background">
        {/* Thread header — on mobile this includes the back arrow.
            Uses safe-area padding-top so it doesn't tuck under the
            notch / status bar on modern phones. */}
        <div
          className={cn(
            'flex items-center gap-3 border-b border-border shrink-0 bg-background',
            isMobile ? 'p-2 pt-[max(0.5rem,env(safe-area-inset-top))]' : 'p-3'
          )}
        >
          {/* Back arrow — desktop hides it (the split-pane stays put),
              mobile shows it to exit the full-screen thread. */}
          <button
            onClick={() => setSelectedId(null)}
            className={cn(
              'size-8 rounded-md hover:bg-muted flex items-center justify-center shrink-0',
              isMobile ? 'flex' : 'hidden'
            )}
            aria-label="Back to conversations"
          >
            <ArrowLeft className="size-5" />
          </button>
          <ColorAvatar initials={other.initials} color={other.avatar} size="sm" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{other.name}</div>
            <div className="text-[10px] text-muted-foreground">Active now</div>
          </div>
          <button className="size-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground shrink-0" aria-label="Call">
            <Phone className="size-4" />
          </button>
          <button className="size-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground shrink-0" aria-label="Video call">
            <Video className="size-4" />
          </button>
          <button
            onClick={() => handleDelete(selected)}
            className="size-8 rounded-md hover:bg-red-500/10 hover:text-red-600 flex items-center justify-center text-muted-foreground shrink-0"
            aria-label="Delete conversation"
          >
            <Trash2 className="size-4" />
          </button>
        </div>

        {/* Message list — the ONLY scrollable region in the thread.
            The wrapper is `relative` so the floating scroll-to-bottom
            button can be positioned absolutely inside it.
            On mobile we use `bg-background` (not `bg-muted/20`) so
            there's no visible color "frame" between the header and
            composer — the whole screen is one uniform surface.
            Padding is kept tight on mobile so messages go edge-to-edge. */}
        <div className="relative flex-1 min-h-0">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className={cn(
              'h-full overflow-y-auto space-y-3',
              isMobile ? 'p-2 bg-background' : 'p-4 bg-muted/20'
            )}
          >
            {selectedMessages.length === 0 ? (
              <div className="text-center text-sm text-muted-foreground py-8">
                No messages yet. Say hello!
              </div>
            ) : (
              selectedMessages.map((msg) => {
                const isMine = msg.senderId === userId
                const sender = selected.participantNames[selected.participantIds.indexOf(msg.senderId)] || msg.senderName
                const senderAvatar = selected.participantAvatars[selected.participantIds.indexOf(msg.senderId)] || 'oklch(0.5 0.005 90)'
                const senderInitials = sender.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
                return (
                  <div key={msg.id} className={cn('flex gap-2 max-w-[80%] animate-in-fade', isMine ? 'ml-auto flex-row-reverse' : '')}>
                    {!isMine && (
                      <ColorAvatar initials={senderInitials} color={senderAvatar} size="xs" className="mt-auto" />
                    )}
                    <div>
                      <div className={cn(
                        'rounded-2xl px-3.5 py-2 text-sm',
                        isMine
                          ? 'bg-brand text-brand-foreground rounded-br-md'
                          : 'bg-card border border-border rounded-bl-md'
                      )}>
                        {msg.text}
                      </div>
                      <div className={cn('text-[10px] text-muted-foreground mt-1', isMine ? 'text-right' : '')}>
                        {new Date(msg.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Scroll-to-bottom button */}
          {showScrollToBottom && (
            <button
              onClick={() => scrollToBottom('smooth')}
              className="absolute bottom-4 right-4 size-9 rounded-full bg-card border border-border shadow-float text-muted-foreground hover:text-foreground hover:scale-105 flex items-center justify-center transition-all animate-in-fade z-10"
              aria-label="Scroll to latest message"
            >
              <ChevronDown className="size-5" />
            </button>
          )}
        </div>

        {/* Composer — pinned at the bottom, never scrolls.
            Uses safe-area padding-bottom so it clears the home
            indicator on modern phones. The emoji button opens a
            popover with a grid of common emojis that append to the
            draft. */}
        <div
          className={cn(
            'border-t border-border shrink-0 bg-background',
            isMobile
              ? 'p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]'
              : 'p-3'
          )}
        >
          <div className="flex items-end gap-2 rounded-xl border border-border bg-card p-2 focus-within:ring-2 focus-within:ring-ring transition-all">
            <button className="size-8 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground shrink-0" aria-label="Attach file">
              <Paperclip className="size-4" />
            </button>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              placeholder="Type a message..."
              rows={1}
              className="flex-1 resize-none bg-transparent text-sm outline-none py-1.5 max-h-32"
            />
            <Popover open={emojiPickerOpen} onOpenChange={setEmojiPickerOpen}>
              <PopoverTrigger asChild>
                <button
                  className={cn(
                    'size-8 rounded-md hover:bg-muted flex items-center justify-center shrink-0 transition-colors',
                    emojiPickerOpen ? 'text-brand bg-brand/10' : 'text-muted-foreground'
                  )}
                  aria-label="Pick emoji"
                >
                  <Smile className="size-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="end"
                sideOffset={8}
                className="w-72 p-0"
              >
                <div className="p-2 border-b border-border flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Emoji</span>
                  <button
                    onClick={() => setEmojiPickerOpen(false)}
                    className="size-6 rounded hover:bg-muted flex items-center justify-center text-muted-foreground"
                    aria-label="Close emoji picker"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-8 gap-0.5 p-2 max-h-64 overflow-y-auto">
                  {EMOJI_SETS.map((emoji, i) => (
                    <button
                      key={`${emoji}-${i}`}
                      onClick={() => insertEmoji(emoji)}
                      className="size-8 flex items-center justify-center rounded hover:bg-accent text-lg leading-none transition-colors"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            <button
              onClick={sendMessage}
              disabled={!draft.trim()}
              className="size-8 rounded-md bg-brand text-brand-foreground hover:bg-brand/90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-all"
              aria-label="Send message"
            >
              <Send className="size-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Messages"
        subtitle={loading ? 'Loading...' : `${conversations.length} conversations`}
        icon={MessageSquare}
        actions={
          <Button size="sm" className="h-9 gap-1.5 bg-brand hover:bg-brand/90 text-brand-foreground" onClick={() => setShowUserSearch(true)}>
            <UserPlus className="size-4" />
            <span className="hidden sm:inline">New chat</span>
          </Button>
        }
      />

      <Card className="shadow-soft overflow-hidden flex flex-col h-[calc(100vh-220px)] min-h-[400px] md:min-h-[500px]">
        <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] h-full min-h-0">
          {/* Conversation list — on mobile this fills the card; on
              desktop it's the left pane. When a conversation is
              selected on desktop, the list stays visible. On mobile,
              the list is hidden behind the full-screen thread overlay. */}
          <div className="flex flex-col border-r border-border min-h-0">
            <div className="p-3 border-b border-border shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations..." className="pl-9 h-9 bg-muted/40 border-0" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto min-h-0">
              {status !== 'ready' || loading ? (
                <div className="p-3 space-y-2">{[1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />)}</div>
              ) : filtered.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  No conversations yet.
                  <button onClick={() => setShowUserSearch(true)} className="block mx-auto mt-2 text-brand hover:underline">Find someone to chat with</button>
                </div>
              ) : (
                filtered.map((conv) => {
                  const other = getOtherParticipant(conv)
                  return (
                    <div
                      key={conv.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => { setSelectedId(conv.id); markRead(conv) }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedId(conv.id)
                          markRead(conv)
                        }
                      }}
                      className={cn(
                        'w-full flex items-start gap-3 p-3 border-b border-border last:border-0 transition-colors text-left hover:bg-accent/60 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                        selectedId === conv.id && 'bg-accent'
                      )}
                    >
                      <div className="relative shrink-0">
                        <ColorAvatar initials={other.initials} color={other.avatar} size="md" />
                        {unreadFor(conv) > 0 && (
                          <span className="absolute -top-1 -right-1 size-4 rounded-full bg-brand text-brand-foreground text-[9px] font-bold flex items-center justify-center">
                            {unreadFor(conv)}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium truncate">{other.name}</span>
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {relativeDate(conv.lastMessageTime)}
                          </span>
                        </div>
                        <p className={cn('text-xs truncate mt-0.5', unreadFor(conv) > 0 ? 'text-foreground font-medium' : 'text-muted-foreground')}>
                          {conv.lastMessage || 'No messages yet'}
                        </p>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(conv) }}
                        className="opacity-0 group-hover:opacity-100 size-6 rounded flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-600 transition-all"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Desktop thread pane — hidden on mobile. The mobile
              thread is rendered as a full-screen overlay below.
              We conditionally render based on `isMobile` so the
              scrollRef only attaches to the visible instance. */}
          <div className="hidden md:flex flex-col h-full min-h-0">
            {selected ? (
              !isMobile && renderThread(false)
            ) : (
              <EmptyState
                icon={MessageSquare}
                title="Select a conversation"
                description="Choose a conversation from the list, or start a new chat."
                className="m-4 border-0"
              />
            )}
          </div>
        </div>
      </Card>

      {/* Mobile full-screen thread overlay.
          When a conversation is selected on mobile, we render the
          thread as a full-screen layer covering everything — topbar,
          bottom nav, the conversation list, all of it. This matches
          the WhatsApp/iMessage mobile pattern.

          We use createPortal to render into document.body so the
          fixed overlay escapes ALL ancestor containers (the <main>
          has overflow + padding, and any CSS transform on an
          ancestor would trap a `fixed` element inside it). The
          portal guarantees the overlay is truly viewport-relative.

          No animation class here — `animate-in-fade` uses
          `transform: translateY(6px)` during the animation, which
          creates a containing block that breaks `fixed` positioning
          and traps the overlay inside its parent. */}
      {selected && isMobile && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-50 bg-background" style={{ animation: 'none' }}>
          {renderThread(true)}
        </div>,
        document.body
      )}

      {/* User search modal — rendered via portal to document.body so
          the `fixed inset-0` backdrop truly covers the full viewport.
          We can't use `animate-in-fade` here because its
          `transform: translateY(6px)` creates a containing block that
          traps `fixed` elements inside the animated parent. The
          Card's `animate-in-scale` is fine because it's not a
          `fixed` element. */}
      {showUserSearch && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowUserSearch(false)}
        >
          <Card className="w-full max-w-md shadow-float animate-in-scale" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-border">
              <h2 className="text-base font-semibold mb-3">Start a new chat</h2>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  value={userSearchQuery}
                  onChange={(e) => handleUserSearch(e.target.value)}
                  placeholder="Search by username or name..."
                  className="pl-9 h-9"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searching ? (
                <div className="p-6 text-center text-sm text-muted-foreground">Searching...</div>
              ) : searchedUsers.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  {userSearchQuery ? 'No users found.' : 'Type a name or username to search.'}
                </div>
              ) : (
                searchedUsers.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => startConversation(user)}
                    className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-accent transition-colors text-left"
                  >
                    <ColorAvatar
                      initials={user.fullName.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
                      color={user.avatar}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{user.fullName}</div>
                      <div className="text-xs text-muted-foreground truncate">@{user.username} · {user.role}</div>
                    </div>
                    <MessageSquare className="size-4 text-muted-foreground" />
                  </button>
                ))
              )}
            </div>
            <div className="p-2 border-t border-border">
              <button
                onClick={() => setShowUserSearch(false)}
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground hover:bg-accent py-2 rounded-md transition-colors"
              >
                Cancel
              </button>
            </div>
          </Card>
        </div>,
        document.body
      )}

      {confirmDialog}
    </div>
  )
}
