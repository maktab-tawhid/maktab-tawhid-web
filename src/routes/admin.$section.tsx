import { createFileRoute, notFound, redirect, useRouterState } from "@tanstack/react-router"
import { Hammer } from "lucide-react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { toFaDigits } from "@/lib/format"
import { can } from "@/modules/access"
import { findSection } from "@/modules/dashboard/sections"

/**
 * Placeholder for dashboard modules not built yet. Each module replaces this
 * with its own route file (e.g. admin.approvals.tsx) in its milestone.
 */
export const Route = createFileRoute("/admin/$section")({
  beforeLoad: ({ context, params }) => {
    const section = findSection(params.section)
    if (!section) throw notFound()
    if (!can(context.currentUser, section.permission)) throw redirect({ to: "/admin" })
    return { section }
  },
  component: SectionPlaceholder,
})

function SectionPlaceholder() {
  const { currentUser, section } = Route.useRouteContext()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <DashboardShell user={currentUser} pathname={pathname} title={section.label}>
      <div className="panel flex max-w-xl flex-col items-start gap-3 p-8">
        <span className="grid size-11 place-items-center rounded-bubble-s bg-accent-soft text-accent-ink">
          <Hammer className="size-5" aria-hidden="true" />
        </span>
        <h2 className="text-[18px]">{section.task}</h2>
        <p className="text-body">این بخش در مرحلهٔ {toFaDigits(section.milestone)} ساخته می‌شود.</p>
      </div>
    </DashboardShell>
  )
}
