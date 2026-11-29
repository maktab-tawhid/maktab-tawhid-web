import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import { type AccountStatus, type Role, roleLabels, statusLabels } from "@/modules/access"

const statusTone: Record<AccountStatus, string> = {
  pending: "bg-tint-sand text-[#7e5822]",
  active: "bg-ok-soft text-ok",
  rejected: "bg-danger-soft text-danger",
  disabled: "bg-line-soft text-faint",
}

export function StatusBadge({ status }: Readonly<{ status: AccountStatus }>) {
  return (
    <span
      className={cn(
        "inline-flex rounded-pill px-2.5 py-0.5 text-[12px] font-bold",
        statusTone[status],
      )}
    >
      {statusLabels[status]}
    </span>
  )
}

export function RoleBadge({ role }: Readonly<{ role: Role }>) {
  return (
    <span
      className={cn(
        "inline-flex rounded-pill px-2.5 py-0.5 text-[12px] font-bold",
        role === "admin" ? "bg-navy-2 text-white" : "bg-accent-soft text-accent-ink",
      )}
    >
      {roleLabels[role]}
    </span>
  )
}

/** One-line feedback above a table after an action. */
export function Notice({
  tone,
  children,
}: Readonly<{ tone: "ok" | "error"; children: ReactNode }>) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "mb-4 rounded-s border px-4 py-3 text-[13.5px]",
        tone === "error"
          ? "border-danger/30 bg-danger-soft text-danger"
          : "border-ok/30 bg-ok-soft text-ok",
      )}
    >
      {children}
    </p>
  )
}
