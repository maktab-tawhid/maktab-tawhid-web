import { createFileRoute, useRouterState } from "@tanstack/react-router"
import { ArrowLeft, UserCheck } from "lucide-react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { toFaDigits } from "@/lib/format"
import { can, roleLabels, roles } from "@/modules/access"
import { getDashboardOverview } from "@/modules/dashboard/dashboard.functions"
import { dashboardSections } from "@/modules/dashboard/sections"

export const Route = createFileRoute("/admin/")({
  loader: () => getDashboardOverview({ data: {} }),
  component: OverviewPage,
})

function OverviewPage() {
  const { currentUser } = Route.useRouteContext()
  const overview = Route.useLoaderData()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const sections = dashboardSections.filter((s) => can(currentUser, s.permission))

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="نمای کلی">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <a
          href={can(currentUser, "users:manage") ? "/admin/approvals" : undefined}
          className="panel flex flex-col gap-1 border-accent/30 bg-accent-soft p-5"
        >
          <span className="flex items-center gap-2 text-[13px] font-bold text-accent-ink">
            <UserCheck className="size-4" aria-hidden="true" />
            در انتظار تأیید
          </span>
          <span
            className="text-[32px] leading-[1.4] font-bold tabular-nums"
            data-testid="pending-count"
          >
            {toFaDigits(overview.pendingSignups)}
          </span>
        </a>
        {roles.map((r) => (
          <div key={r} className="panel flex flex-col gap-1 p-5">
            <span className="text-[13px] text-faint">{roleLabels[r]} (فعال)</span>
            <span className="text-[32px] leading-[1.4] font-bold tabular-nums">
              {toFaDigits(overview.activeByRole[r])}
            </span>
          </div>
        ))}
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
