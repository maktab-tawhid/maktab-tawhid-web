import {
  createFileRoute,
  redirect,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router"
import {
  Archive,
  Check,
  ExternalLink,
  Inbox as InboxIcon,
  Mail,
  MailOpen,
  MessageSquare,
  Reply,
  Trash2,
  X,
} from "lucide-react"
import { useState } from "react"

import { ConfirmDelete } from "@/components/dashboard/content-kit"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { SelectField } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatSolarHijri, toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"
import { can } from "@/modules/access"
import {
  commentStatuses,
  contactStatuses,
  type MessageStatus,
  messageStatusLabels,
} from "@/modules/messages/catalog"
import { inboxListSchema, statusFitsKind } from "@/modules/messages/message-rules"
import {
  deleteMessage,
  type InboxActionResult,
  type InboxItem,
  listInbox,
  setMessageStatus,
} from "@/modules/messages/messages.functions"

/**
 * پیام‌ها — every contact message and article comment with its full text
 * (requirement §2). Supervisors read; admins also approve comments, mark,
 * archive and delete.
 */
export const Route = createFileRoute("/admin/messages")({
  validateSearch: (search) => {
    const parsed = inboxListSchema.parse(search)
    // A status from the other kind (e.g. contact + pending) would show nothing.
    return parsed.status !== "all" && !statusFitsKind(parsed.kind, parsed.status)
      ? { ...parsed, status: "all" as const }
      : parsed
  },
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "messages:read")) throw redirect({ to: "/admin" })
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => listInbox({ data: deps }),
  component: MessagesPage,
})

const statusTone: Record<MessageStatus, string> = {
  new: "bg-accent-soft text-accent-ink",
  read: "bg-line-soft text-faint",
  archived: "bg-line-soft text-faint",
  pending: "bg-tint-sand text-[#7e5822]",
  approved: "bg-ok-soft text-ok",
  rejected: "bg-danger-soft text-danger",
}

function when(iso: string) {
  const d = new Date(iso)
  const time = new Intl.DateTimeFormat("fa-AF", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kabul",
  }).format(d)
  return `${formatSolarHijri(d)}، ${time}`
}

function replyHref(m: InboxItem) {
  const subject = m.subject ? `پاسخ: ${m.subject}` : "پاسخ به نظر شما"
  return `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(subject)}`
}

function MessagesPage() {
  const { currentUser } = Route.useRouteContext()
  const { items, counts, canManage, waitingChats } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const router = useRouter()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [busyId, setBusyId] = useState<number | null>(null)
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null)
  const [removing, setRemoving] = useState<InboxItem | null>(null)

  const isComments = search.kind === "comment"
  const statusOptions = [
    { value: "all" as const, label: "همه" },
    ...(isComments ? commentStatuses : contactStatuses).map((s) => ({
      value: s,
      label: messageStatusLabels[s],
    })),
  ]

  async function run(id: number, action: () => Promise<InboxActionResult>, okText: string) {
    setBusyId(id)
    setNotice(null)
    const failed = {
      tone: "error" as const,
      text: "این کار انجام نشد. صفحه را تازه کنید و دوباره تلاش کنید.",
    }
    try {
      const result = await action()
      setNotice(result.ok ? { tone: "ok", text: okText } : failed)
      await router.invalidate()
    } catch {
      setNotice(failed)
    } finally {
      setBusyId(null)
    }
  }

  const setStatus = (m: InboxItem, status: MessageStatus, okText: string) =>
    run(m.id, () => setMessageStatus({ data: { id: m.id, status } }), okText)

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="پیام‌ها">
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={search.kind}
          onValueChange={(v) =>
            void navigate({ search: { kind: v as "contact" | "comment", status: "all" } })
          }
        >
          <TabsList aria-label="نوع پیام">
            <TabsTrigger value="contact">
              <InboxIcon aria-hidden="true" />
              پیام‌های تماس
              {counts.newContacts ? ` (${toFaDigits(counts.newContacts)} تازه)` : ""}
            </TabsTrigger>
            <TabsTrigger value="comment">
              <MessageSquare aria-hidden="true" />
              نظرهای مقالات
              {counts.pendingComments ? ` (${toFaDigits(counts.pendingComments)} در انتظار)` : ""}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <SelectField
          aria-label="وضعیت"
          value={search.status}
          options={statusOptions}
          size="md"
          tone="surface"
          className="w-44"
          onValueChange={(status) => void navigate({ search: { kind: search.kind, status } })}
        />
      </div>

      {waitingChats ? (
        <a
          href="/admin/chat"
          className="mb-4 flex items-center justify-between gap-3 rounded-s border border-gold/40 bg-tint-sand px-4 py-3 text-[13.5px] text-body hover:border-gold"
        >
          <span className="flex items-center gap-2">
            <MessageSquare className="size-4 text-[#7e5822]" aria-hidden="true" />
            {toFaDigits(waitingChats)} گفتگوی چت زنده هنوز بی‌پاسخ است.
          </span>
          <span className="font-bold text-accent-ink">پاسخ در چت زنده ←</span>
        </a>
      ) : null}

      {!canManage ? (
        <p className="mb-4 text-[12.5px] text-faint">
          شما پیام‌ها را می‌بینید؛ تأیید نظرها و مدیریت پیام‌ها با مدیر است.
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="panel p-6 text-body">
          {isComments ? "نظری در این بخش نیست." : "پیامی در این بخش نیست."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3" data-testid="inbox">
          {items.map((m) => {
            const busy = busyId === m.id
            const unread = m.status === "new" || m.status === "pending"
            return (
              <li
                key={m.id}
                className={cn("panel flex flex-col gap-3 p-5", unread && "border-accent/40")}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold">
                      {m.subject ?? (m.articleTitle ? `نظر دربارهٔ «${m.articleTitle}»` : "نظر")}
                    </p>
                    <p className="text-[12.5px] text-faint">
                      {m.name}
                      {m.email ? (
                        <>
                          {" · "}
                          <span className="ltr inline-block">{m.email}</span>
                        </>
                      ) : null}{" "}
                      · {when(m.createdAt)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex rounded-pill px-2.5 py-0.5 text-[12px] font-bold",
                      statusTone[m.status],
                    )}
                  >
                    {messageStatusLabels[m.status]}
                  </span>
                </div>

                {/* Full text, exactly as sent (requirement §2). */}
                <p className="whitespace-pre-wrap rounded-s bg-paper px-4 py-3 text-[13.5px] leading-[2] text-body">
                  {m.body}
                </p>

                <div className="flex flex-wrap gap-2">
                  {m.articleId ? (
                    <a
                      href={`/articles/${m.articleId}`}
                      target="_blank"
                      rel="noopener"
                      className="btn-more py-1"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      مقاله
                    </a>
                  ) : null}
                  {m.email ? (
                    <a href={replyHref(m)} className="btn-more py-1">
                      <Reply className="size-3.5" aria-hidden="true" />
                      پاسخ با ایمیل
                    </a>
                  ) : null}

                  {canManage && m.kind === "comment" ? (
                    <>
                      {m.status !== "approved" ? (
                        <button
                          type="button"
                          className="btn-solid h-9 px-4"
                          disabled={busy}
                          onClick={() =>
                            setStatus(m, "approved", "نظر تأیید شد و در سایت نمایش داده می‌شود.")
                          }
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          تأیید
                        </button>
                      ) : null}
                      {m.status !== "rejected" ? (
                        <button
                          type="button"
                          className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                          disabled={busy}
                          onClick={() => setStatus(m, "rejected", "نظر رد شد و نمایش داده نمی‌شود.")}
                        >
                          <X className="size-3.5" aria-hidden="true" />
                          {m.status === "approved" ? "پنهان کردن" : "رد"}
                        </button>
                      ) : null}
                    </>
                  ) : null}

                  {canManage && m.kind === "contact" ? (
                    <>
                      {m.status === "new" ? (
                        <button
                          type="button"
                          className="btn-more cursor-pointer py-1"
                          disabled={busy}
                          onClick={() => setStatus(m, "read", "پیام خوانده‌شده علامت خورد.")}
                        >
                          <MailOpen className="size-3.5" aria-hidden="true" />
                          خوانده شد
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-more cursor-pointer py-1"
                          disabled={busy}
                          onClick={() => setStatus(m, "new", "پیام تازه علامت خورد.")}
                        >
                          <Mail className="size-3.5" aria-hidden="true" />
                          علامت تازه
                        </button>
                      )}
                      {m.status !== "archived" ? (
                        <button
                          type="button"
                          className="btn-more cursor-pointer py-1"
                          disabled={busy}
                          onClick={() => setStatus(m, "archived", "پیام بایگانی شد.")}
                        >
                          <Archive className="size-3.5" aria-hidden="true" />
                          بایگانی
                        </button>
                      ) : null}
                    </>
                  ) : null}

                  {canManage ? (
                    <button
                      type="button"
                      className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                      aria-label="حذف"
                      disabled={busy}
                      onClick={() => setRemoving(m)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDelete
        open={!!removing}
        title={removing?.kind === "comment" ? "حذف نظر" : "حذف پیام"}
        text="این مورد برای همیشه حذف می‌شود."
        busy={busyId !== null}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          const target = removing
          if (!target) return
          setRemoving(null)
          await run(target.id, () => deleteMessage({ data: { id: target.id } }), "حذف شد.")
        }}
      />
    </DashboardShell>
  )
}
