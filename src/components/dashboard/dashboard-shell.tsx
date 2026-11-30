import {
  BookOpenText,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Image,
  Inbox,
  LayoutDashboard,
  Library,
  type LucideIcon,
  MessagesSquare,
  UserCheck,
  Users,
} from "lucide-react"
import { type ReactNode, useCallback, useState } from "react"

import { Logo } from "@/components/site/logo"
import { SignOutButton } from "@/components/site/sign-out-button"
import { toFaDigits } from "@/lib/format"
import { useChatSocket } from "@/lib/use-chat-socket"
import { usePolling } from "@/lib/use-polling"
import { cn } from "@/lib/utils"
import { can, roleLabels } from "@/modules/access"
import type { SessionUser } from "@/modules/auth"
import { getChatBadge } from "@/modules/chat/chat.functions"
import { POLL } from "@/modules/chat/chat-rules"
import {
  canOpenSection,
  type DashboardSectionSlug,
  dashboardSections,
} from "@/modules/dashboard/sections"

const icons: Record<DashboardSectionSlug, LucideIcon> = {
  approvals: UserCheck,
  users: Users,
  poster: Image,
  messages: Inbox,
  chat: MessagesSquare,
  scholars: GraduationCap,
  journal: BookOpenText,
  library: Library,
  articles: FileText,
  prayer: Clock,
}

type ShellProps = Readonly<{
  user: SessionUser
  pathname: string
  title: string
  children: ReactNode
}>

/** Dashboard frame: start-side navigation, top bar, content area. RTL, phone-friendly. */
/**
 * Unread chat conversations on every dashboard page (admins only). Updated by
 * the chat WebSocket; this socket does not count as "admin online", only
 * /admin/chat does. Slow polling while the socket is down.
 */
function useChatBadge(enabled: boolean) {
  const [unread, setUnread] = useState(0)
  const refresh = useCallback(async () => {
    try {
      setUnread((await getChatBadge({ data: {} })).unread)
    } catch {
      // Session expired or offline: keep the last count.
    }
  }, [])
  const { connected } = useChatSocket({
    enabled,
    query: "as=admin",
    onEvent: () => void refresh(),
    onOpen: () => void refresh(),
  })
  usePolling(refresh, { enabled: enabled && !connected, fast: POLL.badge, slow: POLL.badge })
  return unread
}

export function DashboardShell({ user, pathname, title, children }: ShellProps) {
  const sections = dashboardSections.filter((s) => canOpenSection(user, s))
  const chatUnread = useChatBadge(can(user, "chat:reply") && pathname !== "/admin/chat")
  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-2.5 rounded-bubble-xs px-3 py-2 text-[14px] whitespace-nowrap transition-colors",
      active
        ? "bg-accent-soft font-bold text-accent-ink"
        : "text-body hover:bg-line-soft hover:text-ink",
    )

  return (
    <div className="min-h-svh bg-paper lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="flex flex-col border-line bg-surface max-lg:border-b lg:sticky lg:top-0 lg:h-svh lg:overflow-y-auto lg:border-e">
        <div className="flex items-center justify-between gap-3 px-4 py-4 lg:px-5">
          <Logo withText={false} />
          <span className="text-[15px] font-bold lg:me-auto">داشبورد مدیریت</span>
        </div>
        <nav
          aria-label="بخش‌های داشبورد"
          className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3"
        >
          <a
            href="/admin"
            aria-current={pathname === "/admin" ? "page" : undefined}
            className={linkClass(pathname === "/admin")}
          >
            <LayoutDashboard className="size-[18px] shrink-0" aria-hidden="true" />
            نمای کلی
          </a>
          {sections.map((s) => {
            const href = `/admin/${s.slug}`
            const active = pathname === href || pathname.startsWith(`${href}/`)
            const Icon = icons[s.slug]
            return (
              <a
                key={s.slug}
                href={href}
                aria-current={active ? "page" : undefined}
                className={linkClass(active)}
              >
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                {s.label}
                {s.slug === "chat" && chatUnread > 0 ? (
                  <span className="ms-auto grid min-w-5 place-items-center rounded-pill bg-accent px-1.5 text-[11px] font-bold text-white">
                    {toFaDigits(chatUnread)}
                    <span className="sr-only"> گفتگوی خوانده‌نشده</span>
                  </span>
                ) : null}
              </a>
            )
          })}
        </nav>
        {/* Signed-in profile, pinned to the end of the sidebar */}
        <div className="flex items-center gap-3 border-t border-line-soft px-4 py-3 max-lg:hidden lg:mt-auto lg:px-5 lg:py-4">
          <span
            className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-[14px] font-bold text-accent-ink"
            aria-hidden="true"
          >
            {user.name.trim().charAt(0) || "؟"}
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-[13.5px] font-bold">{user.name}</span>
            <span className="truncate text-[11.5px] text-faint">{roleLabels[user.role]}</span>
          </span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/85 px-5 py-3 backdrop-blur lg:px-8">
          <h1 className="text-[18px]">{title}</h1>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="icon-btn w-auto gap-1.5 px-3 text-meta"
              target="_blank"
              rel="noopener"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              مشاهدهٔ سایت
            </a>
            {/* On phones the sidebar is a top strip, so the name stays here */}
            <span className="flex flex-col items-end leading-tight lg:hidden">
              <span className="text-[13px] font-bold">{user.name}</span>
              <span className="text-[11px] text-faint">{roleLabels[user.role]}</span>
            </span>
            <SignOutButton className="icon-btn w-auto px-3 text-meta" />
          </div>
        </header>
        <main id="main" className="flex-1 px-5 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
