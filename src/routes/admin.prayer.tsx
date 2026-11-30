import {
  createFileRoute,
  redirect,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router"
import { ClipboardPaste, Save } from "lucide-react"
import { useState } from "react"
import { z } from "zod"

import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { Label, Textarea } from "@/components/ui/input"
import { SelectField } from "@/components/ui/select"
import { toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"
import { can } from "@/modules/access"
import {
  daysInSolarMonth,
  kabulSolarDate,
  normalizeTime,
  type PrayerDay,
  type PrayerField,
  parsePastedTable,
  prayerFields,
  prayerLabels,
  solarMonths,
} from "@/modules/settings/prayer-rules"
import { getPrayerMonth, savePrayerMonth } from "@/modules/settings/settings.functions"

/**
 * اوقات نماز — one table per Afghan solar month, one row per day (requirement
 * §5; scope default G7). The site shows today's row (Kabul).
 */
export const Route = createFileRoute("/admin/prayer")({
  validateSearch: (search) =>
    z
      .object({
        // Default to the current month at request time (not module load time).
        month: z.coerce
          .number()
          .int()
          .min(1)
          .max(12)
          .catch(() => kabulSolarDate().month),
      })
      .parse(search),
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "settings:manage")) throw redirect({ to: "/admin" })
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => getPrayerMonth({ data: { month: deps.month } }),
  component: PrayerAdminPage,
})

type Row = Record<PrayerField, string>
const emptyRow = (): Row => ({ fajr: "", sunrise: "", dhuhr: "", sunset: "", maghrib: "" })

function toRows(month: number, saved: PrayerDay[]): Row[] {
  return Array.from({ length: daysInSolarMonth(month) }, (_, i) => {
    const found = saved.find((d) => d.day === i + 1)
    return found
      ? {
          fajr: found.fajr,
          sunrise: found.sunrise,
          dhuhr: found.dhuhr,
          sunset: found.sunset,
          maghrib: found.maghrib,
        }
      : emptyRow()
  })
}

const monthOptions = solarMonths.map((name, i) => ({ value: String(i + 1), label: name }))

function PrayerAdminPage() {
  const { currentUser } = Route.useRouteContext()
  const saved = Route.useLoaderData()
  const { month } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const router = useRouter()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  // Re-mount the editor when the month or the saved data changes.
  const key = `${month}:${saved.length}:${saved[0]?.fajr ?? ""}`

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="اوقات نماز">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pr-month">ماه</Label>
          <SelectField
            id="pr-month"
            value={String(month)}
            options={monthOptions}
            size="md"
            tone="surface"
            className="w-40"
            onValueChange={(v) => void navigate({ search: { month: Number(v) } })}
          />
        </div>
        <p className="max-w-xl text-[12.5px] leading-[1.9] text-faint">
          امروز {toFaDigits(kabulSolarDate().day)} {solarMonths[kabulSolarDate().month - 1]} است.
          سایت ردیف امروز را نشان می‌دهد؛ اگر برای امروز ردیفی نباشد، اوقات پیش‌فرض نمایش داده می‌شود.
        </p>
      </div>
      <MonthEditor
        key={key}
        month={month}
        initial={toRows(month, saved)}
        onSaved={() => router.invalidate()}
      />
    </DashboardShell>
  )
}

function MonthEditor({
  month,
  initial,
  onSaved,
}: Readonly<{ month: number; initial: Row[]; onSaved: () => Promise<void> }>) {
  const [rows, setRows] = useState<Row[]>(initial)
  const [paste, setPaste] = useState("")
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null)
  const today = kabulSolarDate()

  const set = (day: number, field: PrayerField, value: string) =>
    setRows((rs) => rs.map((r, i) => (i === day - 1 ? { ...r, [field]: value } : r)))

  /** A row is saved when all five cells hold valid times; an empty row is skipped. */
  const rowState = (r: Row): "empty" | "ok" | "bad" => {
    const values = prayerFields.map((f) => r[f].trim())
    if (values.every((v) => !v)) return "empty"
    return values.every((v) => normalizeTime(v)) ? "ok" : "bad"
  }

  function applyPaste() {
    const { rows: parsed, errors } = parsePastedTable(paste)
    const max = daysInSolarMonth(month)
    const outside = parsed.filter((p) => p.day > max).length
    setRows((rs) =>
      rs.map((r, i) => {
        const p = parsed.find((x) => x.day === i + 1)
        return p
          ? {
              fajr: p.fajr,
              sunrise: p.sunrise,
              dhuhr: p.dhuhr,
              sunset: p.sunset,
              maghrib: p.maghrib,
            }
          : r
      }),
    )
    const parts = [`${toFaDigits(parsed.length - outside)} روز وارد جدول شد.`]
    if (errors.length) parts.push(`سطرهای ${errors.map(toFaDigits).join("، ")} خوانده نشد.`)
    if (outside) parts.push(`${toFaDigits(outside)} روز بیرون از این ماه نادیده گرفته شد.`)
    setNotice({
      tone: errors.length ? "error" : "ok",
      text: `${parts.join(" ")} برای ثبت، «ذخیره» را بزنید.`,
    })
    if (!errors.length) setPaste("")
  }

  async function save() {
    const bad = rows.map((r, i) => (rowState(r) === "bad" ? i + 1 : 0)).filter(Boolean)
    if (bad.length) {
      setNotice({
        tone: "error",
        text: `روزهای ${bad.map(toFaDigits).join("، ")} ناقص یا نادرست است (قالب ساعت: ۰۴:۵۲).`,
      })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      const days = rows.map((r, i) => ({ day: i + 1, ...r })).filter((r) => rowState(r) === "ok")
      const result = await savePrayerMonth({ data: { month, days } })
      setNotice({
        tone: "ok",
        text: `اوقات ${toFaDigits(result.saved)} روزِ ماه ${solarMonths[month - 1]} ذخیره شد.`,
      })
      await onSaved()
    } catch {
      setNotice({ tone: "error", text: "ذخیره نشد. ورودی‌ها را بررسی کنید." })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <details className="panel p-5">
        <summary className="flex cursor-pointer items-center gap-2 text-[14px] font-bold">
          <ClipboardPaste className="size-4 text-accent-ink" aria-hidden="true" />
          چسباندن از اکسل یا گوگل شیت
        </summary>
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-[12.5px] leading-[1.9] text-faint">
            هر سطر یک روز: پنج ستون به ترتیب {prayerFields.map((f) => prayerLabels[f]).join("، ")}.
            اگر ستون اول شمارهٔ روز باشد، شش ستون بگذارید. ارقام فارسی و انگلیسی هر دو پذیرفته می‌شود.
          </p>
          <Textarea
            aria-label="جدول چسبانده‌شده"
            dir="ltr"
            rows={5}
            className="min-h-0 font-mono text-[12.5px]"
            placeholder={"04:52\t06:20\t12:12\t17:58\t18:16"}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
          />
          <button
            type="button"
            className="btn-more w-fit cursor-pointer"
            disabled={!paste.trim()}
            onClick={applyPaste}
          >
            وارد کردن در جدول
          </button>
        </div>
      </details>

      <div className="panel overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead className="bg-paper text-[12.5px] text-faint">
            <tr>
              <th className="px-3 py-3 text-start font-medium">روز</th>
              {prayerFields.map((f) => (
                <th key={f} className="px-2 py-3 text-start font-medium">
                  {prayerLabels[f]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const day = i + 1
              const state = rowState(r)
              const isToday = today.month === month && today.day === day
              return (
                <tr
                  key={day}
                  className={cn(
                    "border-t border-line-soft",
                    isToday && "bg-accent-soft/60",
                    state === "bad" && "bg-danger-soft/60",
                  )}
                >
                  <th scope="row" className="px-3 py-1.5 text-start font-bold tabular-nums">
                    {toFaDigits(day)}
                    {isToday ? (
                      <span className="ms-1.5 text-[11px] text-accent-ink">امروز</span>
                    ) : null}
                  </th>
                  {prayerFields.map((f) => (
                    <td key={f} className="px-2 py-1.5">
                      <input
                        aria-label={`${prayerLabels[f]}، روز ${toFaDigits(day)}`}
                        dir="ltr"
                        inputMode="numeric"
                        maxLength={5}
                        placeholder="--:--"
                        value={r[f]}
                        onChange={(e) => set(day, f, e.target.value)}
                        onBlur={(e) => {
                          const t = normalizeTime(e.target.value)
                          if (t) set(day, f, t)
                        }}
                        className={cn(
                          "h-9 w-20 rounded-lg border-[1.5px] border-line bg-surface px-2 text-center tabular-nums focus-visible:border-accent focus-visible:outline-none",
                          r[f] && !normalizeTime(r[f]) && "border-danger",
                        )}
                      />
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end">
        <button type="button" className="btn-solid h-11" disabled={busy} onClick={save}>
          <Save className="size-4" aria-hidden="true" />
          ذخیرهٔ ماه {solarMonths[month - 1]}
        </button>
      </div>
    </div>
  )
}
