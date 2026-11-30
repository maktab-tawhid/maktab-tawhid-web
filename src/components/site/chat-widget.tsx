import { Loader2, MessageCircle, Send, X } from "lucide-react"
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react"
import { formatKabulTime } from "@/lib/format"
import { useChatSocket } from "@/lib/use-chat-socket"
import { usePolling } from "@/lib/use-polling"
import { cn } from "@/lib/utils"
import { type ChatLine, getMyChat, sendChat, startChat } from "@/modules/chat/chat.functions"
import { chatErrorMessages, MESSAGE_MAX, POLL, pollCursor } from "@/modules/chat/chat-rules"
import type { VisitorEvent } from "@/modules/chat/chat-socket-rules"
import { chat } from "@/modules/content"
import { MIN_FILL_MS } from "@/modules/messages/message-rules"

/**
 * Live chat with the secretariat (requirement §2). The visitor gives a name
 * on the first message; the conversation lives in an httpOnly cookie. New
 * messages and admin presence arrive over a WebSocket while the window is
 * open; if the socket is down, the widget polls slowly instead.
 */
export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [started, setStarted] = useState<boolean | null>(null)
  const [lines, setLines] = useState<ChatLine[]>([])
  const [online, setOnline] = useState(false)
  const [text, setText] = useState("")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const lastId = useRef(0)
  const openedAt = useRef(0)

  const merge = useCallback((incoming: ChatLine[]) => {
    if (!incoming.length) return
    setLines((current) => {
      const known = new Set(current.map((l) => l.id))
      const fresh = incoming.filter((l) => !known.has(l.id))
      return fresh.length ? [...current, ...fresh] : current
    })
    lastId.current = Math.max(lastId.current, ...incoming.map((l) => l.id))
  }, [])

  const poll = useCallback(async () => {
    try {
      const res = await getMyChat({ data: { after: pollCursor(lastId.current) } })
      setStarted(!!res.conversation)
      setOnline(res.adminsOnline)
      merge(res.messages)
    } catch {
      // Network hiccup: the next poll retries.
    }
  }, [merge])

  useEffect(() => {
    if (open) {
      openedAt.current ||= Date.now()
      void poll()
    }
  }, [open, poll])

  // Live delivery over WebSocket while the window is open. The socket is tied
  // to the conversation by the chat cookie, so it reconnects once a chat starts.
  const { connected } = useChatSocket({
    enabled: open && started !== null,
    key: started ? "chat" : "anonymous",
    onEvent: (raw) => {
      // A visitor socket only ever receives visitor events.
      const event = raw as VisitorEvent
      if (event.type === "message") merge([event.line])
      else if (event.type === "presence") setOnline(event.online)
    },
    // Catch up on anything sent while the socket was down.
    onOpen: () => void poll(),
  })
  // Fallback when WebSockets are unavailable: slow polling.
  usePolling(poll, {
    enabled: open && started !== null && !connected,
    fast: POLL.fallback,
    slow: POLL.hidden,
  })

  useEffect(() => {
    if (lines.length) listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [lines])

  async function send(e: FormEvent) {
    e.preventDefault()
    const message = text.trim()
    if (!message || sending) return
    setSending(true)
    setError(null)
    try {
      // The server ignores a first message sent within 3 s of opening (bot
      // check); a quick typist just waits that long instead of losing it.
      const elapsed = Date.now() - openedAt.current
      if (!started && elapsed < MIN_FILL_MS + 200) {
        await new Promise((r) => window.setTimeout(r, MIN_FILL_MS + 200 - elapsed))
      }
      const result = started
        ? await sendChat({ data: { message } })
        : await startChat({
            data: {
              name,
              email,
              message,
              website: "",
              elapsedMs: Date.now() - openedAt.current,
            },
          })
      if (!result.ok) {
        setError(chatErrorMessages[result.code])
        if (result.code === "NO_CHAT") setStarted(false)
        return
      }
      setText("")
      await poll()
    } catch {
      setError(chatErrorMessages.INVALID)
    } finally {
      setSending(false)
    }
  }

  const needsName = started === false
  const status = online
    ? "پاسخگو اکنون آنلاین است."
    : "اکنون کسی آنلاین نیست؛ پاسخ در همین‌جا (و اگر ایمیل گذاشته باشید، به ایمیلتان) می‌رسد."

  return (
    <div className="fixed right-[max(24px,env(safe-area-inset-right))] bottom-[max(24px,env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3">
      {open ? (
        <div
          className="panel flex w-[min(360px,calc(100vw-48px))] flex-col p-0"
          role="dialog"
          aria-label={chat.title}
        >
          <div className="bg-linear-155 from-navy-1 to-navy-2 px-5 py-4 text-white">
            <h4 className="text-[14.5px]">{chat.title}</h4>
            <p className="flex items-center gap-1.5 text-[12px] text-white/70">
              <span
                className={cn("size-2 rounded-full", online ? "bg-[#3ccf7a]" : "bg-white/40")}
                aria-hidden="true"
              />
              {started === null ? chat.subtitle : status}
            </p>
          </div>

          <div
            ref={listRef}
            aria-live="polite"
            className="flex max-h-80 min-h-44 flex-col gap-2 overflow-y-auto bg-paper p-4 text-[13px] leading-[1.9]"
          >
            <div className="max-w-[85%] self-start rounded-bubble-s border border-line bg-surface p-3 text-body">
              {chat.welcome}
            </div>
            {lines.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap rounded-bubble-s p-3",
                  m.sender === "visitor"
                    ? "self-end bg-accent-btn text-white"
                    : "self-start border border-line bg-surface text-body",
                )}
              >
                {m.body}
                <span
                  className={cn(
                    "mt-1 block text-[10.5px]",
                    m.sender === "visitor" ? "text-white/70" : "text-faint",
                  )}
                >
                  {m.sender === "admin" ? "دبیرخانه · " : ""}
                  {formatKabulTime(new Date(m.createdAt))}
                </span>
              </div>
            ))}
            {started === null ? (
              <Loader2
                className="size-4 animate-spin self-center text-faint"
                aria-label="در حال بارگذاری"
              />
            ) : null}
          </div>

          <form onSubmit={send} className="flex flex-col gap-2 border-t border-line-soft p-3">
            {error ? (
              <p role="alert" className="text-[12px] text-danger">
                {error}
              </p>
            ) : null}
            {needsName ? (
              <div className="grid grid-cols-2 gap-2">
                <label className="sr-only" htmlFor="chat-name">
                  نام شما
                </label>
                <input
                  id="chat-name"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="نام شما"
                  className="h-10 min-w-0 rounded-s border-[1.5px] border-line bg-paper px-3 text-[13px] focus:border-accent focus:outline-none"
                />
                <label className="sr-only" htmlFor="chat-email">
                  ایمیل (اختیاری)
                </label>
                <input
                  id="chat-email"
                  type="email"
                  dir="ltr"
                  maxLength={191}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ایمیل (اختیاری)"
                  className="h-10 min-w-0 rounded-s border-[1.5px] border-line bg-paper px-3 text-[13px] focus:border-accent focus:outline-none"
                />
              </div>
            ) : null}
            <div className="flex gap-2">
              <label className="sr-only" htmlFor="chat-input">
                {chat.placeholder}
              </label>
              <input
                id="chat-input"
                required
                maxLength={MESSAGE_MAX}
                value={text}
                disabled={started === null}
                onChange={(e) => setText(e.target.value)}
                placeholder={chat.placeholder}
                className="h-10 min-w-0 flex-1 rounded-s border-[1.5px] border-line bg-paper px-3 text-[13px] focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                className="btn-solid h-10 px-4"
                disabled={sending || started === null}
              >
                {sending ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="size-3.5" aria-hidden="true" />
                )}
                {chat.send}
              </button>
            </div>
          </form>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={chat.title}
        className="grid size-14 cursor-pointer place-items-center rounded-full bg-navy-2 text-white shadow-up transition-colors hover:bg-accent-btn"
      >
        {open ? (
          <X className="size-5" aria-hidden="true" />
        ) : (
          <MessageCircle className="size-5" aria-hidden="true" />
        )}
      </button>
    </div>
  )
}
