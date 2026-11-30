import { createFileRoute, redirect, useNavigate, useRouterState } from "@tanstack/react-router"
import { ArrowRight, CheckCheck, Loader2, Mail, RotateCcw, Send } from "lucide-react"
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react"
import { z } from "zod"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { formatKabulTime, formatSolarHijri, toFaDigits } from "@/lib/format"
import { useChatSocket } from "@/lib/use-chat-socket"
import { usePolling } from "@/lib/use-polling"
import { cn } from "@/lib/utils"
import { can } from "@/modules/access"
import {
  type ChatLine,
  type ConversationSummary,
  getChat,
  listChats,
  replyChat,
  setChatStatus,
} from "@/modules/chat/chat.functions"
import { chatErrorMessages, MESSAGE_MAX, POLL, pollCursor } from "@/modules/chat/chat-rules"
import type { AdminEvent } from "@/modules/chat/chat-socket-rules"

/**
 * چت زنده — visitor conversations, answered from the dashboard (requirement
 * §2, admins only). New messages arrive over a WebSocket (this page counts
 * as "admin online" for visitors); if the socket is down, it polls instead.
 */
export const Route = createFileRoute("/admin/chat")({
  validateSearch: (search) => z.object({ c: z.uuid().optional().catch(undefined) }).parse(search),
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "chat:reply")) throw redirect({ to: "/admin" })
  },
  loaderDeps: ({ search }) => ({ include: search.c }),
  loader: ({ deps }) => listChats({ data: { include: deps.include } }),
  component: ChatPage,
})

function relative(iso: string) {
  const d = new Date(iso)
  const sameDay = formatSolarHijri(d) === formatSolarHijri(new Date())
  return sameDay ? formatKabulTime(d) : formatSolarHijri(d, { year: undefined })
}

function ChatPage() {
  const { currentUser } = Route.useRouteContext()
  const initial = Route.useLoaderData()
  const { c: selected } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [convs, setConvs] = useState<ConversationSummary[]>(initial)

  const refreshList = useCallback(async () => {
    setConvs(await listChats({ data: { visible: !document.hidden, include: selected } }))
  }, [selected])

  // The open conversation registers its fetch here, so pushes reach it.
  const threadFetch = useRef<(() => Promise<void>) | null>(null)
  const listTimer = useRef<number | undefined>(undefined)
  const refreshSoon = () => {
    window.clearTimeout(listTimer.current)
    listTimer.current = window.setTimeout(() => void refreshList(), 250)
  }

  const { connected } = useChatSocket({
    enabled: true,
    query: "as=admin&page=chat",
    onEvent: (raw) => {
      const event = raw as AdminEvent
      if (event.type === "message" && event.conversationId === selected) {
        // Fetch (rather than append) so the message is also marked read.
        void threadFetch.current?.()
      }
      refreshSoon()
    },
    onOpen: () => {
      void refreshList()
      void threadFetch.current?.()
    },
  })
  usePolling(refreshList, { enabled: !connected, fast: POLL.visible, slow: POLL.hidden })

  const current = convs.find((c) => c.id === selected) ?? null
  const totalUnread = convs.reduce((n, c) => n + (c.unread > 0 ? 1 : 0), 0)

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="چت زنده">
      <div className="grid h-[calc(100svh-170px)] min-h-[520px] overflow-hidden rounded-bubble border border-line bg-surface lg:grid-cols-[320px_1fr]">
        {/* Conversation list (hidden on phones while a conversation is open) */}
        <aside
          className={cn(
            "flex min-h-0 flex-col border-line-soft lg:border-e",
            selected && "max-lg:hidden",
          )}
        >
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
            <h2 className="flex items-center gap-2 text-[14.5px]">
              گفتگوها
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-normal",
                  connected ? "text-ok" : "text-faint",
                )}
                title={connected ? "اتصال زنده برقرار است" : "در حال اتصال دوباره…"}
              >
                <span
                  className={cn("size-2 rounded-full", connected ? "bg-ok" : "bg-line")}
                  aria-hidden="true"
                />
                {connected ? "زنده" : "در حال اتصال…"}
              </span>
            </h2>
            <span className="text-[12px] text-faint">
              {totalUnread ? `${toFaDigits(totalUnread)} خوانده‌نشده` : "همه خوانده شده"}
            </span>
          </div>
          {convs.length === 0 ? (
            <p className="p-6 text-[13px] text-body">هنوز گفتگویی شروع نشده است.</p>
          ) : (
            <ul className="min-h-0 flex-1 overflow-y-auto" data-testid="chat-list">
              {convs.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => void navigate({ search: { c: c.id } })}
                    aria-current={c.id === selected ? "true" : undefined}
                    className={cn(
                      "flex w-full cursor-pointer flex-col gap-0.5 border-b border-line-soft px-4 py-3 text-start transition-colors hover:bg-paper",
                      c.id === selected && "bg-accent-soft hover:bg-accent-soft",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-bold">{c.name}</span>
                      <span className="shrink-0 text-[11.5px] text-faint">
                        {relative(c.lastMessageAt)}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] text-body">
                        {c.previewFrom === "admin" ? "شما: " : ""}
                        {c.preview}
                      </span>
                      {c.unread > 0 ? (
                        <span className="grid min-w-5 shrink-0 place-items-center rounded-pill bg-accent px-1.5 text-[11px] font-bold text-white">
                          {toFaDigits(c.unread)}
                        </span>
                      ) : c.status === "closed" ? (
                        <span className="shrink-0 text-[11px] text-faint">بسته</span>
                      ) : !c.lastAdminReplyAt ? (
                        <span className="shrink-0 text-[11px] font-bold text-[#7e5822]">
                          بی‌پاسخ
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Open conversation */}
        <section className={cn("flex min-h-0 flex-col", !selected && "max-lg:hidden")}>
          {current ? (
            <Conversation
              key={current.id}
              conv={current}
              connected={connected}
              fetchRef={threadFetch}
              onBack={() => void navigate({ search: {} })}
              onChanged={refreshList}
            />
          ) : (
            <p className="m-auto p-6 text-center text-[13px] text-faint">
              {selected ? "این گفتگو پیدا نشد." : "یک گفتگو را از فهرست انتخاب کنید."}
            </p>
          )}
        </section>
      </div>
    </DashboardShell>
  )
}

function Conversation({
  conv,
  connected,
  fetchRef,
  onBack,
  onChanged,
}: Readonly<{
  conv: ConversationSummary
  connected: boolean
  fetchRef: { current: (() => Promise<void>) | null }
  onBack: () => void
  onChanged: () => Promise<void>
}>) {
  const [lines, setLines] = useState<ChatLine[]>([])
  const [loaded, setLoaded] = useState(false)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastId = useRef(0)
  const listRef = useRef<HTMLDivElement>(null)

  const poll = useCallback(async () => {
    try {
      const res = await getChat({
        data: { id: conv.id, after: pollCursor(lastId.current), visible: !document.hidden },
      })
      setLines((current) => {
        const known = new Set(current.map((l) => l.id))
        const fresh = res.messages.filter((l) => !known.has(l.id))
        return fresh.length ? [...current, ...fresh] : current
      })
      if (res.messages.length) {
        lastId.current = Math.max(lastId.current, ...res.messages.map((l) => l.id))
      }
      setError(null)
    } catch {
      setError("ارتباط با سرور قطع شد؛ دوباره تلاش می‌شود…")
    } finally {
      setLoaded(true)
    }
  }, [conv.id])

  // Initial load and pushes from the page's socket; polling only as a fallback.
  useEffect(() => {
    fetchRef.current = poll
    void poll()
    return () => {
      fetchRef.current = null
    }
  }, [poll, fetchRef])
  usePolling(poll, { enabled: !connected, fast: POLL.visible, slow: POLL.hidden })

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
      const result = await replyChat({ data: { id: conv.id, message } })
      if (!result.ok) {
        setError(chatErrorMessages[result.code])
        return
      }
      setText("")
      // The socket pushes the reply too; fetching now just shows it at once.
      await Promise.all([poll(), onChanged()])
    } catch {
      setError(chatErrorMessages.INVALID)
    } finally {
      setSending(false)
    }
  }

  async function toggleStatus() {
    try {
      await setChatStatus({
        data: { id: conv.id, status: conv.status === "open" ? "closed" : "open" },
      })
      await onChanged()
    } catch {
      setError(chatErrorMessages.INVALID)
    }
  }

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            className="icon-btn size-9 cursor-pointer lg:hidden"
            aria-label="بازگشت به فهرست"
            onClick={onBack}
          >
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold">{conv.name}</p>
            {conv.email ? (
              <a
                href={`mailto:${encodeURIComponent(conv.email)}`}
                className="ltr inline-flex items-center gap-1 text-[12px] text-accent-ink hover:underline"
              >
                <Mail className="size-3" aria-hidden="true" />
                {conv.email}
              </a>
            ) : (
              <p className="text-[12px] text-faint">بدون ایمیل</p>
            )}
          </div>
        </div>
        <button type="button" className="btn-more cursor-pointer py-1" onClick={toggleStatus}>
          {conv.status === "open" ? (
            <>
              <CheckCheck className="size-3.5" aria-hidden="true" />
              بستن گفتگو
            </>
          ) : (
            <>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              بازکردن دوباره
            </>
          )}
        </button>
      </header>

      <div
        ref={listRef}
        aria-live="polite"
        data-testid="chat-thread"
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-paper p-4 text-[13.5px] leading-[1.9]"
      >
        {!loaded ? (
          <Loader2 className="m-auto size-5 animate-spin text-faint" aria-label="در حال بارگذاری" />
        ) : null}
        {lines.map((m) => (
          <div
            key={m.id}
            className={cn(
              "max-w-[75%] whitespace-pre-wrap rounded-bubble-s p-3",
              m.sender === "admin"
                ? "self-end bg-accent-btn text-white"
                : "self-start border border-line bg-surface text-body",
            )}
          >
            {m.body}
            <span
              className={cn(
                "mt-1 block text-[10.5px]",
                m.sender === "admin" ? "text-white/70" : "text-faint",
              )}
            >
              {relative(m.createdAt)}
            </span>
          </div>
        ))}
      </div>

      <form onSubmit={send} className="flex flex-col gap-2 border-t border-line-soft p-3">
        {error ? <Notice tone="error">{error}</Notice> : null}
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="chat-reply">
            پاسخ شما
          </label>
          <textarea
            id="chat-reply"
            rows={2}
            maxLength={MESSAGE_MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends, Shift+Enter adds a line.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
            placeholder="پاسخ خود را بنویسید… (Enter برای ارسال)"
            className="min-h-11 min-w-0 flex-1 resize-none rounded-s border-[1.5px] border-line bg-paper px-3 py-2 text-[13.5px] focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="btn-solid h-11 self-end px-4"
            disabled={sending || !text.trim()}
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-4" aria-hidden="true" />
            )}
            ارسال
          </button>
        </div>
      </form>
    </>
  )
}
