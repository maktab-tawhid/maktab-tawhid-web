import { createFileRoute, Outlet, redirect } from "@tanstack/react-router"

import { can } from "@/modules/access"

/**
 * Dashboard layout guard. Signed-out visitors go to /auth; signed-in members
 * without dashboard access go home. Every server function re-checks on its own.
 */
export const Route = createFileRoute("/admin")({
  beforeLoad: ({ context }) => {
    const currentUser = context.currentUser
    if (!currentUser) throw redirect({ to: "/auth" })
    if (!can(currentUser, "dashboard:access")) throw redirect({ to: "/" })
    return { currentUser }
  },
  head: () => ({
    meta: [{ title: "داشبورد مدیریت | مکتب توحید" }, { name: "robots", content: "noindex" }],
  }),
  component: Outlet,
})
