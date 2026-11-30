import { createFileRoute, useRouterState } from "@tanstack/react-router"
import { ArrowLeft, FileText, Inbox, MessageSquare, UserCheck } from "lucide-react"
import type { ReactNode } from "react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"
import { roleLabels, roles } from "@/modules/access"
import { articleStatuses, articleStatusLabels } from "@/modules/content/catalog"
import { getDashboardOverview } from "@/modules/dashboard/dashboard.functions"
import { canOpenSection, dashboardSections } from "@/modules/dashboard/sections"

export const Route = createFileRoute("/admin/")({
  loader: () => getDashboardOverview({ data: {} }),
  component: OverviewPage,
})

function Stat({
  label,
  value,
  href,
  icon,
  highlight,
  testId,
}: Readonly<{
  label: string
  value: number
  href?: string
  icon?: ReactNode
  highlight?: boolean
  testId?: string
}>) {
  const className = cn(
    "panel flex flex-col gap-1 p-5",
    highlight && "border-accent/30 bg-accent-soft",
  )
  const body = (
    <>
      <span
        className={cn(
          "flex items-center gap-2 text-[13px]",
          highlight ? "font-bold text-accent-ink" : "text-faint",
        )}
      >
        {icon}
        {label}
      </span>
      <span className="text-[32px] leading-[1.4] font-bold tabular-nums" data-testid={testId}>
        {toFaDigits(value)}
      </span>
    </>
  )
  return href ? (
    <a href={href} className={className}>
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  )
}

function OverviewPage() {
  const { currentUser } = Route.useRouteContext()
  const { users, content, inbox, myArticles } = Route.useLoaderData()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const sections = dashboardSections.filter((s) => canOpenSection(currentUser, s))
  const icon = (Icon: typeof UserCheck) => <Icon className="size-4" aria-hidden="true" />

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="نمای کلی">
      <div className="flex flex-col gap-4">
        {users ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="در انتظار تأیید"
              value={users.pendingSignups}
              href={currentUser.role === "admin" ? "/admin/approvals" : undefined}
              icon={icon(UserCheck)}
              highlight
              testId="pending-count"
            />
            {roles.map((r) => (
              <Stat key={r} label={`${roleLabels[r]} (فعال)`} value={users.activeByRole[r]} />
            ))}
          </div>
        ) : null}

        {inbox ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="پیام‌های تازه"
              value={inbox.newContacts}
              href="/admin/messages"
              icon={icon(Inbox)}
              highlight={inbox.newContacts > 0}
            />
            <Stat
              label="نظرهای در انتظار تأیید"
              value={inbox.pendingComments}
              href="/admin/messages?kind=comment&status=pending"
              icon={icon(MessageSquare)}
              highlight={inbox.pendingComments > 0}
            />
          </div>
        ) : null}

        {content ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="مقالات در انتظار بررسی"
              value={content.pendingArticles}
              href="/admin/articles"
              icon={icon(FileText)}
              highlight
              testId="pending-articles"
            />
            <Stat label="اساتید" value={content.scholars} href="/admin/scholars" />
            <Stat label="شماره‌های مجله" value={content.issues} href="/admin/journal" />
            <Stat label="کتاب‌ها" value={content.books} href="/admin/library" />
          </div>
        ) : null}

        {myArticles ? (
          <div className="grid gap-4 sm:grid-cols-3">
            {articleStatuses.map((s) => (
              <Stat
                key={s}
                label={`مقالات من: ${articleStatusLabels[s]}`}
                value={myArticles[s]}
                href="/admin/articles"
                highlight={s === "pending"}
              />
            ))}
          </div>
        ) : null}
      </div>

      <section className="mt-8">
        <h2 className="mb-4 text-[17px]">بخش‌های داشبورد</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sections.map((s) => (
            <li key={s.slug}>
              <a
                href={`/admin/${s.slug}`}
                className="pa-card group flex-row items-center justify-between gap-3 p-4"
              >
                <span>
                  <span className="block text-[14.5px] font-bold group-hover:text-accent-ink">
                    {s.label}
                  </span>
                  <span className="block text-[12.5px] text-faint">{s.task}</span>
                </span>
                <ArrowLeft className="size-4 shrink-0 text-accent-ink" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </DashboardShell>
  )
}
