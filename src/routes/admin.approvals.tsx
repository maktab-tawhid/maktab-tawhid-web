import { createFileRoute, redirect, useRouter, useRouterState } from "@tanstack/react-router"
import { Check, Mail, X } from "lucide-react"
import { useState } from "react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice, RoleBadge, StatusBadge } from "@/components/dashboard/user-badges"
import { Modal } from "@/components/patterns/modal"
import { Label, Textarea } from "@/components/ui/input"
import { formatSolarHijri, toFaDigits } from "@/lib/format"
import { can } from "@/modules/access"
import { type UserActionResult, userErrorMessages } from "@/modules/users/user-rules"
import {
  approveUser,
  listUsers,
  rejectUser,
  type UserListItem,
} from "@/modules/users/users.functions"

/** تأیید ثبت‌نام — pending signups first, recent rejections below (requirement §1, §7). */
export const Route = createFileRoute("/admin/approvals")({
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "users:manage")) throw redirect({ to: "/admin" })
  },
  loader: async () => {
    const [pending, rejected] = await Promise.all([
      listUsers({ data: { status: "pending" } }),
      listUsers({ data: { status: "rejected" } }),
    ])
    return { pending, rejected: rejected.slice(0, 20) }
  },
  component: ApprovalsPage,
})

function date(iso: string) {
  return formatSolarHijri(new Date(iso))
}

function ApprovalsPage() {
  const { currentUser } = Route.useRouteContext()
  const { pending, rejected } = Route.useLoaderData()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null)
  const [rejecting, setRejecting] = useState<UserListItem | null>(null)
  const [reason, setReason] = useState("")

  async function run(id: string, action: () => Promise<UserActionResult>, okText: string) {
    setBusyId(id)
    setNotice(null)
    const result = await action()
    setBusyId(null)
    setNotice(
      result.ok
        ? { tone: "ok", text: okText }
        : { tone: "error", text: userErrorMessages[result.code] },
    )
    await router.invalidate()
  }

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="تأیید ثبت‌نام">
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <section aria-labelledby="pending-title">
        <h2 id="pending-title" className="mb-3 text-[17px]">
          در انتظار تأیید ({toFaDigits(pending.length)})
        </h2>
        {pending.length === 0 ? (
          <p className="panel p-6 text-body">درخواست تازه‌ای در انتظار تأیید نیست.</p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {pending.map((u) => (
              <li key={u.id} className="panel flex flex-col gap-3 p-5" data-testid="pending-user">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold">{u.name}</p>
                    <p className="ltr truncate text-[13px] text-body">{u.email}</p>
                  </div>
                  <RoleBadge role={u.role} />
                </div>
                <p className="text-[12.5px] text-faint">تاریخ ثبت‌نام: {date(u.createdAt)}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-solid h-10 px-4"
                    disabled={busyId === u.id}
                    onClick={() =>
                      run(
                        u.id,
                        () => approveUser({ data: { userId: u.id } }),
                        `حساب «${u.name}» تأیید شد و به او ایمیل ارسال شد.`,
                      )
                    }
                  >
                    <Check className="size-4" aria-hidden="true" />
                    تأیید
                  </button>
                  <button
                    type="button"
                    className="btn-more h-10 cursor-pointer px-4 text-danger hover:border-danger hover:bg-danger-soft"
                    disabled={busyId === u.id}
                    onClick={() => {
                      setReason("")
                      setRejecting(u)
                    }}
                  >
                    <X className="size-4" aria-hidden="true" />
                    رد
                  </button>
                  <a href={`mailto:${u.email}`} className="btn-more h-10 px-4">
                    <Mail className="size-4" aria-hidden="true" />
                    ایمیل
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {rejected.length > 0 ? (
        <section aria-labelledby="rejected-title" className="mt-10">
          <h2 id="rejected-title" className="mb-3 text-[17px]">
            رد شده‌های اخیر
          </h2>
          <div className="panel overflow-x-auto p-0">
            <table className="w-full min-w-[620px] text-[13.5px]">
              <thead className="bg-paper text-[12.5px] text-faint">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">کاربر</th>
                  <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-4 py-3 text-start font-medium">دلیل</th>
                  <th className="px-4 py-3 text-start font-medium">تاریخ بررسی</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rejected.map((u) => (
                  <tr key={u.id} className="border-t border-line-soft">
                    <td className="px-4 py-3">
                      <span className="block font-bold">{u.name}</span>
                      <span className="ltr block text-[12px] text-faint">{u.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3 text-body">{u.statusReason ?? "—"}</td>
                    <td className="px-4 py-3 text-faint">
                      {u.reviewedAt ? date(u.reviewedAt) : "—"}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        className="btn-more cursor-pointer py-1"
                        disabled={busyId === u.id}
                        onClick={() =>
                          run(
                            u.id,
                            () => approveUser({ data: { userId: u.id } }),
                            `حساب «${u.name}» تأیید شد.`,
                          )
                        }
                      >
                        تأیید
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <Modal
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title={`رد درخواست ${rejecting?.name ?? ""}`}
        closeLabel="انصراف"
        footer={
          <>
            <button
              type="button"
              className="btn-more cursor-pointer"
              onClick={() => setRejecting(null)}
            >
              انصراف
            </button>
            <button
              type="button"
              className="btn-solid bg-danger hover:bg-danger/90"
              onClick={async () => {
                const target = rejecting
                if (!target) return
                setRejecting(null)
                await run(
                  target.id,
                  () => rejectUser({ data: { userId: target.id, reason } }),
                  `درخواست «${target.name}» رد شد و به او ایمیل ارسال شد.`,
                )
              }}
            >
              رد درخواست
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reject-reason">دلیل (اختیاری؛ در ایمیل برای متقاضی ارسال می‌شود)</Label>
          <Textarea
            id="reject-reason"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder="مثلاً: مدارک علمی ارسال نشده است."
          />
        </div>
      </Modal>
    </DashboardShell>
  )
}
