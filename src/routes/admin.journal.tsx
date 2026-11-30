import { createFileRoute, redirect, useRouterState } from "@tanstack/react-router"
import { FileText, Pencil, Plus, Trash2 } from "lucide-react"
import { type FormEvent, useState } from "react"

import {
  ConfirmDelete,
  Field,
  FileField,
  type FileValue,
  LinesField,
  useContentAction,
  VisibilityBadge,
} from "@/components/dashboard/content-kit"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { Modal } from "@/components/patterns/modal"
import { Input, Label, Textarea } from "@/components/ui/input"
import { SelectField } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { formatFileSize, toFaDigits } from "@/lib/format"
import { can } from "@/modules/access"
import { type JournalTopic, journalTopicLabels, journalTopics } from "@/modules/content/catalog"
import {
  createJournalIssue,
  deleteJournalIssue,
  type JournalAdminItem,
  listJournalAdmin,
  updateJournalIssue,
} from "@/modules/content/journal.functions"

/** مجله — upload an issue with its details (requirement §4). */
export const Route = createFileRoute("/admin/journal")({
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "content:manage")) throw redirect({ to: "/admin" })
  },
  loader: () => listJournalAdmin({ data: {} }),
  component: JournalAdminPage,
})

interface Draft {
  id?: number
  number: number | ""
  title: string
  summary: string
  highlights: string[]
  topic: JournalTopic
  dateLabel: string
  cover: FileValue | null
  legacyCover: string | null
  pdf: FileValue | null
  published: boolean
}

const topicOptions = journalTopics.map((t) => ({ value: t, label: journalTopicLabels[t] }))

function toDraft(i: JournalAdminItem): Draft {
  return {
    id: i.id,
    number: i.number,
    title: i.title,
    summary: i.summary,
    highlights: i.highlights,
    topic: i.topic,
    dateLabel: i.dateLabel,
    cover: i.coverFileId ? { id: i.coverFileId, name: "جلد فعلی" } : null,
    legacyCover: i.coverFileId ? null : i.cover,
    pdf: i.pdfFileId ? { id: i.pdfFileId, name: `مجله شماره ${toFaDigits(i.number)}.pdf` } : null,
    published: i.published,
  }
}

function JournalAdminPage() {
  const { currentUser } = Route.useRouteContext()
  const issues = Route.useLoaderData()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { notice, busy, run } = useContentAction()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [removing, setRemoving] = useState<JournalAdminItem | null>(null)

  const nextNumber = (issues[0]?.number ?? 0) + 1
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d))

  async function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft) return
    const data = {
      number: Number(draft.number),
      title: draft.title,
      summary: draft.summary,
      highlights: draft.highlights,
      topic: draft.topic,
      dateLabel: draft.dateLabel,
      coverFileId: draft.cover?.id ?? null,
      removeLegacyCover: !draft.legacyCover,
      pdfFileId: draft.pdf?.id ?? null,
      published: draft.published,
    }
    const id = draft.id
    const ok = await run(
      () => (id ? updateJournalIssue({ data: { ...data, id } }) : createJournalIssue({ data })),
      `شمارهٔ ${toFaDigits(data.number)} ذخیره شد.`,
    )
    if (ok) setDraft(null)
  }

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="مجله">
      {notice && !draft ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-body">
          همه مشخصات مجله را می‌بینند؛ فایل PDF فقط برای اعضای ثبت‌نام‌شده قابل دانلود است.
        </p>
        <button
          type="button"
          className="btn-solid h-11"
          onClick={() =>
            setDraft({
              number: nextNumber,
              title: "",
              summary: "",
              highlights: [],
              topic: "kalam",
              dateLabel: "",
              cover: null,
              legacyCover: null,
              pdf: null,
              published: true,
            })
          }
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن شماره
        </button>
      </div>

      <div className="panel overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-[13.5px]">
          <thead className="bg-paper text-[12.5px] text-faint">
            <tr>
              <th className="px-4 py-3 text-start font-medium">شماره</th>
              <th className="px-4 py-3 text-start font-medium">عنوان</th>
              <th className="px-4 py-3 text-start font-medium">موضوع</th>
              <th className="px-4 py-3 text-start font-medium">فایل</th>
              <th className="px-4 py-3 text-start font-medium">وضعیت</th>
              <th className="px-4 py-3 text-end font-medium">اقدام</th>
            </tr>
          </thead>
          <tbody>
            {issues.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-body">
                  هنوز شماره‌ای ثبت نشده است.
                </td>
              </tr>
            ) : null}
            {issues.map((i) => (
              <tr key={i.id} className="border-t border-line-soft align-middle">
                <td className="px-4 py-3 font-bold tabular-nums">{toFaDigits(i.number)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {i.cover ? (
                      <img
                        src={i.cover}
                        alt=""
                        className="h-12 w-9 shrink-0 rounded-[3px_6px_6px_3px] object-cover"
                      />
                    ) : null}
                    <span>
                      <span className="block font-bold">{i.title}</span>
                      <span className="block text-[12px] text-faint">{i.dateLabel}</span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-body">{journalTopicLabels[i.topic]}</td>
                <td className="px-4 py-3 text-body">
                  {i.pdfUrl ? (
                    <a
                      href={i.pdfUrl}
                      className="inline-flex items-center gap-1 text-accent-ink hover:underline"
                    >
                      <FileText className="size-3.5" aria-hidden="true" />
                      PDF{i.pdfSizeBytes ? ` (${formatFileSize(i.pdfSizeBytes)})` : ""}
                    </a>
                  ) : (
                    <span className="text-faint">بدون فایل</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <VisibilityBadge published={i.published} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      className="btn-more cursor-pointer py-1"
                      onClick={() => setDraft(toDraft(i))}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      ویرایش
                    </button>
                    <button
                      type="button"
                      className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                      aria-label={`حذف شماره ${toFaDigits(i.number)}`}
                      onClick={() => setRemoving(i)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "ویرایش شمارهٔ مجله" : "افزودن شمارهٔ مجله"}
        closeLabel="انصراف"
        wide
        footer={
          <>
            <button
              type="button"
              className="btn-more cursor-pointer"
              onClick={() => setDraft(null)}
            >
              انصراف
            </button>
            <button type="submit" form="journal-form" className="btn-solid" disabled={busy}>
              ذخیره
            </button>
          </>
        }
      >
        {draft ? (
          <form id="journal-form" onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            {notice?.tone === "error" ? (
              <div className="sm:col-span-2">
                <Notice tone="error">{notice.text}</Notice>
              </div>
            ) : null}
            <Field label="شمارهٔ مسلسل" htmlFor="j-number">
              <Input
                id="j-number"
                type="number"
                dir="ltr"
                required
                min={1}
                max={9999}
                value={draft.number}
                onChange={(e) => set("number", e.target.value === "" ? "" : Number(e.target.value))}
              />
            </Field>
            <Field label="تاریخ انتشار" htmlFor="j-date" hint="مثلاً «حمل ۱۴۰۳»؛ خالی = ماه جاری.">
              <Input
                id="j-date"
                maxLength={64}
                value={draft.dateLabel}
                onChange={(e) => set("dateLabel", e.target.value)}
              />
            </Field>
            <Field label="عنوان" htmlFor="j-title">
              <Input
                id="j-title"
                required
                minLength={3}
                maxLength={255}
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <Field label="موضوع" htmlFor="j-topic">
              <SelectField
                id="j-topic"
                value={draft.topic}
                options={topicOptions}
                onValueChange={(v) => set("topic", v)}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="معرفی شماره" htmlFor="j-summary">
                <Textarea
                  id="j-summary"
                  required
                  minLength={10}
                  maxLength={3000}
                  value={draft.summary}
                  onChange={(e) => set("summary", e.target.value)}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <LinesField
                label="عناوین برجستهٔ این شماره"
                value={draft.highlights}
                onChange={(v) => set("highlights", v)}
                rows={3}
              />
            </div>
            <FileField
              label="جلد"
              kind="image"
              value={draft.cover}
              previewUrl={draft.legacyCover}
              onClearPreview={() => set("legacyCover", null)}
              onChange={(v) => set("cover", v)}
            />
            <FileField
              label="فایل PDF مجله"
              kind="pdf"
              value={draft.pdf}
              onChange={(v) => set("pdf", v)}
            />
            <Label className="flex cursor-pointer items-center gap-3 sm:col-span-2">
              <Switch checked={draft.published} onCheckedChange={(v) => set("published", v)} />
              نمایش در سایت
            </Label>
          </form>
        ) : null}
      </Modal>

      <ConfirmDelete
        open={!!removing}
        title="حذف شمارهٔ مجله"
        text={`شمارهٔ ${toFaDigits(removing?.number ?? 0)} با جلد و فایل PDF آن برای همیشه حذف می‌شود.`}
        busy={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          const target = removing
          if (!target) return
          setRemoving(null)
          await run(
            () => deleteJournalIssue({ data: { id: target.id } }),
            `شمارهٔ ${toFaDigits(target.number)} حذف شد.`,
          )
        }}
      />
    </DashboardShell>
  )
}
