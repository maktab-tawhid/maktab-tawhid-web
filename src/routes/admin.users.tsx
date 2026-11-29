import {
  createFileRoute,
  redirect,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router"
import { KeyRound, Plus, Search, UserCheck, UserX } from "lucide-react"
import { type FormEvent, useState } from "react"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice, RoleBadge, StatusBadge } from "@/components/dashboard/user-badges"
import { Modal } from "@/components/patterns/modal"
import { Input, Label } from "@/components/ui/input"
import { SelectField } from "@/components/ui/select"
import { formatSolarHijri, toFaDigits } from "@/lib/format"
import { accountStatuses, can, type Role, roleLabels, roles, statusLabels } from "@/modules/access"
import {
  listUsersSchema,
  type UserActionResult,
  userErrorMessages,
} from "@/modules/users/user-rules"
import {
  createUser,
  listUsers,
  sendPasswordReset,
  updateUser,
} from "@/modules/users/users.functions"

/** مدیریت کاربران — list, filter, create, change role, enable/disable (requirement §1, §7). */
export const Route = createFileRoute("/admin/users")({
  validateSearch: (search) => listUsersSchema.parse(search),
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "users:manage")) throw redirect({ to: "/admin" })
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => listUsers({ data: deps }),
  component: UsersPage,
})

const roleOptions = roles.map((r) => ({ value: r, label: roleLabels[r] }))
const roleFilterOptions = [{ value: "all" as const, label: "همهٔ نقش‌ها" }, ...roleOptions]
const statusOptions = [
  { value: "all" as const, label: "همهٔ وضعیت‌ها" },
  ...accountStatuses.map((s) => ({ value: s, label: statusLabels[s] })),
]

type NoticeState = { tone: "ok" | "error"; text: string } | null

function UsersPage() {
  const { currentUser } = Route.useRouteContext()
  const users = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const router = useRouter()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<NoticeState>(null)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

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

  function onFilter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    void navigate({
      search: listUsersSchema.parse({
        q: form.get("q") ?? "",
        status: form.get("status") ?? "all",
        role: form.get("role") ?? "all",
      }),
    })
  }

  async function onCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setCreateError(null)
    const result = await createUser({
      data: {
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        role: String(form.get("role") ?? "researcher") as Role,
      },
    })
    if (!result.ok) {
      setCreateError(userErrorMessages[result.code])
      return
    }
    setCreating(false)
    setNotice({ tone: "ok", text: "کاربر ساخته شد و پیوند تعیین رمز عبور به ایمیل او ارسال شد." })
    await router.invalidate()
  }

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="مدیریت کاربران">
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <form
          onSubmit={onFilter}
          className="flex flex-wrap items-end gap-2"
          key={JSON.stringify(search)}
        >
          <label className="search-field h-11 max-w-[280px]">
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">جستجو</span>
            <input name="q" type="search" defaultValue={search.q} placeholder="نام یا ایمیل…" />
          </label>
          <SelectField
            name="status"
            aria-label="وضعیت"
            defaultValue={search.status}
            options={statusOptions}
            size="md"
            tone="surface"
            className="w-44"
          />
          <SelectField
            name="role"
            aria-label="نقش"
            defaultValue={search.role}
            options={roleFilterOptions}
            size="md"
            tone="surface"
            className="w-40"
          />
          <button type="submit" className="btn-more h-11 cursor-pointer">
            اعمال
          </button>
        </form>
        <button
          type="button"
          className="btn-solid h-11"
          onClick={() => {
            setCreateError(null)
            setCreating(true)
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن کاربر
        </button>
      </div>

      <p className="mb-2 text-[12.5px] text-faint">{toFaDigits(users.length)} کاربر</p>
      <div className="panel overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-[13.5px]">
          <thead className="bg-paper text-[12.5px] text-faint">
            <tr>
              <th className="px-4 py-3 text-start font-medium">کاربر</th>
              <th className="px-4 py-3 text-start font-medium">نقش</th>
              <th className="px-4 py-3 text-start font-medium">وضعیت</th>
              <th className="px-4 py-3 text-start font-medium">عضویت</th>
              <th className="px-4 py-3 text-end font-medium">اقدام</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-body">
                  کاربری با این مشخصات پیدا نشد.
                </td>
              </tr>
            ) : null}
            {users.map((u) => {
              const self = u.id === currentUser.id
              const busy = busyId === u.id
              const manageable = u.status === "active" || u.status === "disabled"
              return (
                <tr key={u.id} className="border-t border-line-soft align-middle">
                  <td className="px-4 py-3">
                    <span className="block font-bold">
                      {u.name}{" "}
                      {self ? (
                        <span className="text-[12px] font-normal text-faint">(شما)</span>
                      ) : null}
                    </span>
                    <span className="ltr block text-[12px] text-faint">{u.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    {self || !manageable ? (
                      <RoleBadge role={u.role} />
                    ) : (
                      <SelectField
                        aria-label={`نقش ${u.name}`}
                        value={u.role}
                        options={roleOptions}
                        disabled={busy}
                        size="sm"
                        tone="surface"
                        className="w-32"
                        onValueChange={(role) => {
                          if (role === u.role) return
                          void run(
                            u.id,
                            () => updateUser({ data: { userId: u.id, role } }),
                            `نقش «${u.name}» به ${roleLabels[role]} تغییر کرد.`,
                          )
                        }}
                      />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-4 py-3 text-faint">
                    {formatSolarHijri(new Date(u.createdAt))}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      {u.status === "pending" ? (
                        <a href="/admin/approvals" className="btn-more py-1">
                          بررسی
                        </a>
                      ) : null}
                      {!self && u.status === "active" ? (
                        <button
                          type="button"
                          className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                          disabled={busy}
                          onClick={() =>
                            run(
                              u.id,
                              () => updateUser({ data: { userId: u.id, status: "disabled" } }),
                              `حساب «${u.name}» غیرفعال شد.`,
                            )
                          }
                        >
                          <UserX className="size-3.5" aria-hidden="true" />
                          غیرفعال
                        </button>
                      ) : null}
                      {!self && u.status === "disabled" ? (
                        <button
                          type="button"
                          className="btn-more cursor-pointer py-1"
                          disabled={busy}
                          onClick={() =>
                            run(
                              u.id,
                              () => updateUser({ data: { userId: u.id, status: "active" } }),
                              `حساب «${u.name}» دوباره فعال شد.`,
                            )
                          }
                        >
                          <UserCheck className="size-3.5" aria-hidden="true" />
                          فعال‌سازی
                        </button>
                      ) : null}
                      {u.status === "active" ? (
                        <button
                          type="button"
                          className="btn-more cursor-pointer py-1"
                          disabled={busy}
                          title="ارسال پیوند تعیین رمز عبور به ایمیل کاربر"
                          onClick={() =>
                            run(
                              u.id,
                              () => sendPasswordReset({ data: { userId: u.id } }),
                              `پیوند تعیین رمز عبور برای «${u.name}» ارسال شد.`,
                            )
                          }
                        >
                          <KeyRound className="size-3.5" aria-hidden="true" />
                          پیوند رمز
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="افزودن کاربر"
        closeLabel="انصراف"
        footer={
          <>
            <button
              type="button"
              className="btn-more cursor-pointer"
              onClick={() => setCreating(false)}
            >
              انصراف
            </button>
            <button type="submit" form="create-user" className="btn-solid">
              ساخت حساب
            </button>
          </>
        }
      >
        <form id="create-user" onSubmit={onCreate} className="flex flex-col gap-4">
          {createError ? <Notice tone="error">{createError}</Notice> : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-name">نام و نام خانوادگی</Label>
            <Input id="c-name" name="name" required minLength={2} maxLength={120} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-email">ایمیل</Label>
            <Input id="c-email" name="email" type="email" dir="ltr" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-role">نقش</Label>
            <SelectField id="c-role" name="role" defaultValue="researcher" options={roleOptions} />
          </div>
          <p className="text-[12.5px] leading-[1.9] text-faint">
            حساب بلافاصله فعال می‌شود و پیوند تعیین رمز عبور (معتبر تا یک ساعت) به ایمیل کاربر ارسال
            می‌شود.
          </p>
        </form>
      </Modal>
    </DashboardShell>
  )
}
