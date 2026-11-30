import { createFileRoute, redirect, useRouterState } from "@tanstack/react-router"
import { FileText, Pencil, Plus, Star, Trash2 } from "lucide-react"
import { type FormEvent, useState } from "react"

import {
  ConfirmDelete,
  Field,
  FileField,
  type FileValue,
  useContentAction,
  VisibilityBadge,
} from "@/components/dashboard/content-kit"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { Modal } from "@/components/patterns/modal"
import { Input, Label, Textarea } from "@/components/ui/input"
import { SelectField } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatFileSize, toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"
import { can } from "@/modules/access"
import {
  type BookAdminItem,
  createBook,
  deleteBook,
  listBooksAdmin,
  updateBook,
} from "@/modules/content/books.functions"
import {
  type BookAudience,
  type BookTopic,
  bookAudienceLabels,
  bookAudiences,
  bookTopicLabels,
  bookTopics,
} from "@/modules/content/catalog"

/** کتابخانه — upload a book as مکتبی (members) or عمومی (everyone) (requirement §4). */
export const Route = createFileRoute("/admin/library")({
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "content:manage")) throw redirect({ to: "/admin" })
  },
  loader: () => listBooksAdmin({ data: {} }),
  component: LibraryAdminPage,
})

interface Draft {
  id?: number
  title: string
  author: string
  summary: string
  topic: BookTopic
  audience: BookAudience
  cover: FileValue | null
  legacyCover: string | null
  pdf: FileValue | null
  featured: boolean
  published: boolean
}

const topicOptions = bookTopics.map((t) => ({ value: t, label: bookTopicLabels[t] }))
const audienceOptions = bookAudiences.map((a) => ({ value: a, label: bookAudienceLabels[a] }))

function toDraft(b: BookAdminItem): Draft {
  return {
    id: b.id,
    title: b.title,
    author: b.author,
    summary: b.summary,
    topic: b.topic,
    audience: b.audience,
    cover: b.coverFileId ? { id: b.coverFileId, name: "جلد فعلی" } : null,
    legacyCover: b.coverFileId ? null : b.cover,
    pdf: b.pdfFileId ? { id: b.pdfFileId, name: `${b.title}.pdf` } : null,
    featured: b.featured,
    published: b.published,
  }
}

function AudienceBadge({ audience }: Readonly<{ audience: BookAudience }>) {
  return (
    <span
      className={cn(
        "inline-flex rounded-pill px-2.5 py-0.5 text-[12px] font-bold",
        audience === "maktabi" ? "bg-navy-2 text-white" : "bg-accent-soft text-accent-ink",
      )}
    >
      {audience === "maktabi" ? "مکتبی" : "عمومی"}
    </span>
  )
}

function LibraryAdminPage() {
  const { currentUser } = Route.useRouteContext()
  const books = Route.useLoaderData()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { notice, busy, run } = useContentAction()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [removing, setRemoving] = useState<BookAdminItem | null>(null)
  const [filter, setFilter] = useState<"all" | BookAudience>("all")

  const list = books.filter((b) => filter === "all" || b.audience === filter)
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d))

  async function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft) return
    const data = {
      title: draft.title,
      author: draft.author,
      summary: draft.summary,
      topic: draft.topic,
      audience: draft.audience,
      coverFileId: draft.cover?.id ?? null,
      removeLegacyCover: !draft.legacyCover,
      pdfFileId: draft.pdf?.id ?? null,
      featured: draft.featured,
      published: draft.published,
    }
    const id = draft.id
    const ok = await run(
      () => (id ? updateBook({ data: { ...data, id } }) : createBook({ data })),
      `«${draft.title}» ذخیره شد.`,
    )
    if (ok) setDraft(null)
  }

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="کتابخانه">
      {notice && !draft ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <TabsList aria-label="دسته‌بندی دسترسی">
            <TabsTrigger value="all">همه ({toFaDigits(books.length)})</TabsTrigger>
            {bookAudiences.map((a) => (
              <TabsTrigger key={a} value={a}>
                {bookAudienceLabels[a]} ({toFaDigits(books.filter((b) => b.audience === a).length)})
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <button
          type="button"
          className="btn-solid h-11"
          onClick={() =>
            setDraft({
              title: "",
              author: "",
              summary: "",
              topic: "kalam",
              audience: "general",
              cover: null,
              legacyCover: null,
              pdf: null,
              featured: false,
              published: true,
            })
          }
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن کتاب
        </button>
      </div>

      <div className="panel overflow-x-auto p-0">
        <table className="w-full min-w-[780px] text-[13.5px]">
          <thead className="bg-paper text-[12.5px] text-faint">
            <tr>
              <th className="px-4 py-3 text-start font-medium">کتاب</th>
              <th className="px-4 py-3 text-start font-medium">موضوع</th>
              <th className="px-4 py-3 text-start font-medium">دسترسی</th>
              <th className="px-4 py-3 text-start font-medium">فایل</th>
              <th className="px-4 py-3 text-start font-medium">وضعیت</th>
              <th className="px-4 py-3 text-end font-medium">اقدام</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-body">
                  کتابی در این دسته نیست.
                </td>
              </tr>
            ) : null}
            {list.map((b) => (
              <tr key={b.id} className="border-t border-line-soft align-middle">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {b.cover ? (
                      <img
                        src={b.cover}
                        alt=""
                        className="h-12 w-8 shrink-0 rounded-[3px_6px_6px_3px] bg-tint-blue object-cover"
                      />
                    ) : null}
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-bold">
                        {b.title}
                        {b.featured ? (
                          <Star className="size-3.5 fill-gold text-gold" aria-label="کتاب گزیده" />
                        ) : null}
                      </span>
                      <span className="block text-[12px] text-faint">{b.author}</span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-body">{bookTopicLabels[b.topic]}</td>
                <td className="px-4 py-3">
                  <AudienceBadge audience={b.audience} />
                </td>
                <td className="px-4 py-3">
                  {b.pdfUrl ? (
                    <a
                      href={b.pdfUrl}
                      className="inline-flex items-center gap-1 text-accent-ink hover:underline"
                    >
                      <FileText className="size-3.5" aria-hidden="true" />
                      PDF{b.pdfSizeBytes ? ` (${formatFileSize(b.pdfSizeBytes)})` : ""}
                    </a>
                  ) : (
                    <span className="text-faint">بدون فایل</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <VisibilityBadge published={b.published} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      className="btn-more cursor-pointer py-1"
                      onClick={() => setDraft(toDraft(b))}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      ویرایش
                    </button>
                    <button
                      type="button"
                      className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                      aria-label={`حذف ${b.title}`}
                      onClick={() => setRemoving(b)}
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
        title={draft?.id ? "ویرایش کتاب" : "افزودن کتاب"}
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
            <button type="submit" form="book-form" className="btn-solid" disabled={busy}>
              ذخیره
            </button>
          </>
        }
      >
        {draft ? (
          <form id="book-form" onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            {notice?.tone === "error" ? (
              <div className="sm:col-span-2">
                <Notice tone="error">{notice.text}</Notice>
              </div>
            ) : null}
            <Field label="عنوان کتاب" htmlFor="b-title">
              <Input
                id="b-title"
                required
                minLength={2}
                maxLength={255}
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <Field label="مؤلف" htmlFor="b-author">
              <Input
                id="b-author"
                required
                minLength={2}
                maxLength={191}
                value={draft.author}
                onChange={(e) => set("author", e.target.value)}
              />
            </Field>
            <Field
              label="دسته‌بندی دسترسی"
              htmlFor="b-audience"
              hint={
                draft.audience === "maktabi"
                  ? "فقط اعضای ثبت‌نام‌شده این کتاب را می‌بینند و دانلود می‌کنند."
                  : "همه بازدیدکنندگان می‌بینند و دانلود می‌کنند."
              }
            >
              <SelectField
                id="b-audience"
                value={draft.audience}
                options={audienceOptions}
                onValueChange={(v) => set("audience", v)}
              />
            </Field>
            <Field label="موضوع" htmlFor="b-topic">
              <SelectField
                id="b-topic"
                value={draft.topic}
                options={topicOptions}
                onValueChange={(v) => set("topic", v)}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="خلاصه و شناسنامهٔ اثر" htmlFor="b-summary">
                <Textarea
                  id="b-summary"
                  required
                  minLength={2}
                  maxLength={3000}
                  value={draft.summary}
                  onChange={(e) => set("summary", e.target.value)}
                />
              </Field>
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
              label="فایل PDF کتاب"
              kind="pdf"
              value={draft.pdf}
              onChange={(v) => set("pdf", v)}
            />
            <div className="flex flex-wrap gap-6 sm:col-span-2">
              <Label className="flex cursor-pointer items-center gap-3">
                <Switch checked={draft.published} onCheckedChange={(v) => set("published", v)} />
                نمایش در سایت
              </Label>
              <Label className="flex cursor-pointer items-center gap-3">
                <Switch checked={draft.featured} onCheckedChange={(v) => set("featured", v)} />
                کتاب گزیده (بالای صفحهٔ کتابخانه)
              </Label>
            </div>
          </form>
        ) : null}
      </Modal>

      <ConfirmDelete
        open={!!removing}
        title="حذف کتاب"
        text={`«${removing?.title ?? ""}» با جلد و فایل PDF آن برای همیشه حذف می‌شود.`}
        busy={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          const target = removing
          if (!target) return
          setRemoving(null)
          await run(() => deleteBook({ data: { id: target.id } }), `«${target.title}» حذف شد.`)
        }}
      />
    </DashboardShell>
  )
}
