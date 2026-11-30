import { createFileRoute, redirect, useNavigate, useRouterState } from "@tanstack/react-router"
import { Check, ExternalLink, FileText, Pencil, Plus, Send, Star, Trash2, X } from "lucide-react"
import { type FormEvent, useState } from "react"

import {
  ConfirmDelete,
  Field,
  FileField,
  type FileValue,
  LinesField,
  useContentAction,
} from "@/components/dashboard/content-kit"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { Modal } from "@/components/patterns/modal"
import { Input, Label, Textarea } from "@/components/ui/input"
import { SelectField } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatSolarHijri, toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"
import { can, canAny } from "@/modules/access"
import {
  type ArticleAdminItem,
  createArticle,
  deleteArticle,
  listArticlesAdmin,
  listMyArticles,
  reviewArticle,
  submitArticle,
  updateArticle,
  updateMySubmission,
  withdrawMySubmission,
} from "@/modules/content/articles.functions"
import {
  type ArticleAudience,
  type ArticleStatus,
  type ArticleTopic,
  articleAudienceLabels,
  articleAudiences,
  articleStatuses,
  articleStatusLabels,
  articleTopicLabels,
  articleTopics,
} from "@/modules/content/catalog"
import { articleListSchema, canAuthorEdit } from "@/modules/content/content-rules"

/**
 * مقالات — admins upload articles (اعضا / عمومی) and review researcher
 * submissions; researchers see and submit their own (requirement §4, old site).
 */
export const Route = createFileRoute("/admin/articles")({
  validateSearch: (search) => articleListSchema.parse(search),
  beforeLoad: ({ context }) => {
    if (!canAny(context.currentUser, ["content:manage", "articles:submit"])) {
      throw redirect({ to: "/admin" })
    }
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) =>
    can(context.currentUser, "content:manage")
      ? { mode: "manage" as const, ...(await listArticlesAdmin({ data: deps })) }
      : { mode: "mine" as const, items: await listMyArticles({ data: {} }) },
  component: ArticlesAdminPage,
})

const topicOptions = articleTopics.map((t) => ({ value: t, label: articleTopicLabels[t] }))
const audienceOptions = articleAudiences.map((a) => ({ value: a, label: articleAudienceLabels[a] }))

const statusTone: Record<ArticleStatus, string> = {
  pending: "bg-tint-sand text-[#7e5822]",
  published: "bg-ok-soft text-ok",
  rejected: "bg-danger-soft text-danger",
}

function StatusPill({ status }: Readonly<{ status: ArticleStatus }>) {
  return (
    <span
      className={cn(
        "inline-flex rounded-pill px-2.5 py-0.5 text-[12px] font-bold",
        statusTone[status],
      )}
    >
      {articleStatusLabels[status]}
    </span>
  )
}

interface Draft {
  id?: number
  title: string
  author: string
  topic: ArticleTopic
  abstract: string
  body: string
  keywords: string[]
  pdf: FileValue | null
  audience: ArticleAudience
  dateLabel: string
  featured: boolean
}

function toDraft(a: ArticleAdminItem): Draft {
  return {
    id: a.id,
    title: a.title,
    author: a.author,
    topic: a.topic,
    abstract: a.abstract,
    body: a.body,
    keywords: a.keywords,
    pdf: a.pdfFileId ? { id: a.pdfFileId, name: `${a.title}.pdf` } : null,
    audience: a.audience,
    dateLabel: a.dateLabel,
    featured: a.featured,
  }
}

function ArticlesAdminPage() {
  const { currentUser } = Route.useRouteContext()
  const data = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { notice, busy, run } = useContentAction()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [removing, setRemoving] = useState<ArticleAdminItem | null>(null)
  const [reviewing, setReviewing] = useState<{
    item: ArticleAdminItem
    decision: "publish" | "reject"
  } | null>(null)
  const [reviewNote, setReviewNote] = useState("")
  const [reviewAudience, setReviewAudience] = useState<ArticleAudience>("public")

  const manage = data.mode === "manage"
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d))

  function newDraft(): Draft {
    return {
      title: "",
      author: manage ? "" : currentUser.name,
      topic: "kalam",
      abstract: "",
      body: "",
      keywords: [],
      pdf: null,
      audience: "public",
      dateLabel: "",
      featured: false,
    }
  }

  async function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft) return
    const base = {
      title: draft.title,
      author: draft.author,
      topic: draft.topic,
      abstract: draft.abstract,
      body: draft.body,
      keywords: draft.keywords,
      pdfFileId: draft.pdf?.id ?? null,
    }
    const id = draft.id
    let ok: boolean
    if (manage) {
      const full = {
        ...base,
        audience: draft.audience,
        dateLabel: draft.dateLabel,
        featured: draft.featured,
      }
      ok = await run(
        () => (id ? updateArticle({ data: { ...full, id } }) : createArticle({ data: full })),
        id ? "مقاله ذخیره شد." : "مقاله منتشر شد.",
      )
    } else {
      ok = await run(
        () => (id ? updateMySubmission({ data: { ...base, id } }) : submitArticle({ data: base })),
        "مقاله برای بررسی ارسال شد. نتیجه به ایمیل شما اطلاع داده می‌شود.",
      )
    }
    if (ok) setDraft(null)
  }

  const items = data.items
  const title = manage ? "مقالات" : "مقالات من"

  return (
    <DashboardShell user={currentUser} pathname={pathname} title={title}>
      {notice && !draft ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {manage ? (
          <Tabs
            value={search.status}
            onValueChange={(v) => void navigate({ search: { status: v as ArticleStatus } })}
          >
            <TabsList aria-label="وضعیت مقالات">
              {articleStatuses.map((s) => (
                <TabsTrigger key={s} value={s}>
                  {articleStatusLabels[s]} ({toFaDigits(data.counts[s])})
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : (
          <p className="max-w-xl text-[13px] leading-[1.9] text-body">
            مقاله‌های شما پس از بررسی مدیر در سایت منتشر می‌شوند. تا پیش از انتشار می‌توانید آن‌ها را
            ویرایش یا پس بگیرید.
          </p>
        )}
        <button type="button" className="btn-solid h-11" onClick={() => setDraft(newDraft())}>
          {manage ? (
            <Plus className="size-4" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          {manage ? "افزودن مقاله" : "ارسال مقالهٔ تازه"}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="panel p-6 text-body">
          {manage
            ? `مقاله‌ای با وضعیت «${articleStatusLabels[search.status]}» نیست.`
            : "هنوز مقاله‌ای ارسال نکرده‌اید."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3" data-testid="article-list">
          {items.map((a) => (
            <li key={a.id} className="panel flex flex-col gap-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[15px] font-bold">
                    {a.title}
                    {a.featured ? (
                      <Star className="size-3.5 fill-gold text-gold" aria-label="پژوهش برگزیده" />
                    ) : null}
                  </p>
                  <p className="text-[12.5px] text-faint">
                    {a.author}
                    {a.submitterName && manage ? ` · ارسال: ${a.submitterName}` : ""} ·{" "}
                    {articleTopicLabels[a.topic]} · {a.dateLabel} ·{" "}
                    {formatSolarHijri(new Date(a.createdAt))}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={a.status} />
                  {a.status === "published" ? (
                    <span className="rounded-pill bg-accent-soft px-2.5 py-0.5 text-[12px] font-bold text-accent-ink">
                      {articleAudienceLabels[a.audience]}
                    </span>
                  ) : null}
                  {a.pdfFileId ? (
                    <FileText className="size-4 text-faint" aria-label="دارای PDF" />
                  ) : null}
                </div>
              </div>
              <p className="line-clamp-2 text-[13px] leading-[1.9] text-body">{a.abstract}</p>
              {a.reviewNote ? (
                <p className="rounded-s bg-paper px-3 py-2 text-[12.5px] text-body">
                  <span className="font-bold">نظر داور: </span>
                  {a.reviewNote}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <a
                  href={`/articles/${a.id}`}
                  target="_blank"
                  rel="noopener"
                  className="btn-more py-1"
                >
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                  {a.status === "published" ? "مشاهده" : "پیش‌نمایش"}
                </a>
                {manage && a.status !== "published" ? (
                  <button
                    type="button"
                    className="btn-solid h-9 px-4"
                    disabled={busy}
                    onClick={() => {
                      setReviewNote("")
                      setReviewAudience(a.audience)
                      setReviewing({ item: a, decision: "publish" })
                    }}
                  >
                    <Check className="size-3.5" aria-hidden="true" />
                    انتشار
                  </button>
                ) : null}
                {manage && a.status === "pending" ? (
                  <button
                    type="button"
                    className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                    disabled={busy}
                    onClick={() => {
                      setReviewNote("")
                      setReviewing({ item: a, decision: "reject" })
                    }}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    رد
                  </button>
                ) : null}
                {manage || canAuthorEdit(a.status) ? (
                  <button
                    type="button"
                    className="btn-more cursor-pointer py-1"
                    onClick={() => setDraft(toDraft(a))}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    ویرایش
                  </button>
                ) : null}
                {manage || canAuthorEdit(a.status) ? (
                  <button
                    type="button"
                    className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                    onClick={() => setRemoving(a)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    {manage ? "حذف" : "پس گرفتن"}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Create / edit */}
      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={
          draft?.id
            ? "ویرایش مقاله"
            : manage
              ? "افزودن مقاله (منتشر می‌شود)"
              : "ارسال مقاله برای بررسی"
        }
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
            <button type="submit" form="article-form" className="btn-solid" disabled={busy}>
              {manage ? "ذخیره" : "ارسال برای بررسی"}
            </button>
          </>
        }
      >
        {draft ? (
          <form id="article-form" onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            {notice?.tone === "error" ? (
              <div className="sm:col-span-2">
                <Notice tone="error">{notice.text}</Notice>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <Field label="عنوان مقاله" htmlFor="a-title">
                <Input
                  id="a-title"
                  required
                  minLength={5}
                  maxLength={255}
                  value={draft.title}
                  onChange={(e) => set("title", e.target.value)}
                />
              </Field>
            </div>
            <Field label="نویسنده" htmlFor="a-author" hint="همان‌طور که روی مقاله نمایش داده می‌شود.">
              <Input
                id="a-author"
                required
                minLength={2}
                maxLength={191}
                value={draft.author}
                onChange={(e) => set("author", e.target.value)}
              />
            </Field>
            <Field label="دپارتمان" htmlFor="a-topic">
              <SelectField
                id="a-topic"
                value={draft.topic}
                options={topicOptions}
                onValueChange={(v) => set("topic", v)}
              />
            </Field>
            {manage ? (
              <>
                <Field
                  label="دسته‌بندی دسترسی"
                  htmlFor="a-audience"
                  hint={
                    draft.audience === "members"
                      ? "فقط اعضای ثبت‌نام‌شده می‌بینند."
                      : "همه بازدیدکنندگان می‌بینند."
                  }
                >
                  <SelectField
                    id="a-audience"
                    value={draft.audience}
                    options={audienceOptions}
                    onValueChange={(v) => set("audience", v)}
                  />
                </Field>
                <Field
                  label="تاریخ انتشار"
                  htmlFor="a-date"
                  hint="مثلاً «ثور ۱۴۰۳»؛ خالی = ماه جاری."
                >
                  <Input
                    id="a-date"
                    maxLength={64}
                    value={draft.dateLabel}
                    onChange={(e) => set("dateLabel", e.target.value)}
                  />
                </Field>
              </>
            ) : null}
            <div className="sm:col-span-2">
              <Field label="چکیده" htmlFor="a-abstract">
                <Textarea
                  id="a-abstract"
                  required
                  minLength={20}
                  maxLength={3000}
                  rows={4}
                  className="min-h-0"
                  value={draft.abstract}
                  onChange={(e) => set("abstract", e.target.value)}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field
                label="متن کامل"
                htmlFor="a-body"
                hint="بندها را با یک سطر خالی از هم جدا کنید."
              >
                <Textarea
                  id="a-body"
                  required
                  minLength={20}
                  maxLength={200000}
                  rows={12}
                  value={draft.body}
                  onChange={(e) => set("body", e.target.value)}
                />
              </Field>
            </div>
            <LinesField
              label="واژگان کلیدی"
              value={draft.keywords}
              onChange={(v) => set("keywords", v)}
              rows={3}
            />
            <FileField
              label="نسخهٔ PDF (اختیاری)"
              kind="pdf"
              value={draft.pdf}
              onChange={(v) => set("pdf", v)}
            />
            {manage ? (
              <Label className="flex cursor-pointer items-center gap-3 sm:col-span-2">
                <Switch checked={draft.featured} onCheckedChange={(v) => set("featured", v)} />
                پژوهش برگزیده (بالای صفحهٔ مقالات)
              </Label>
            ) : null}
          </form>
        ) : null}
      </Modal>

      {/* Review */}
      <Modal
        open={!!reviewing}
        onClose={() => setReviewing(null)}
        title={reviewing?.decision === "publish" ? "انتشار مقاله" : "رد مقاله"}
        closeLabel="انصراف"
        footer={
          <>
            <button
              type="button"
              className="btn-more cursor-pointer"
              onClick={() => setReviewing(null)}
            >
              انصراف
            </button>
            <button
              type="button"
              className={cn(
                "btn-solid",
                reviewing?.decision === "reject" && "bg-danger hover:bg-danger/90",
              )}
              disabled={busy}
              onClick={async () => {
                const target = reviewing
                if (!target) return
                setReviewing(null)
                await run(
                  () =>
                    reviewArticle({
                      data: {
                        id: target.item.id,
                        decision: target.decision,
                        audience: reviewAudience,
                        note: reviewNote,
                      },
                    }),
                  target.decision === "publish"
                    ? `«${target.item.title}» منتشر شد.`
                    : `«${target.item.title}» رد شد.`,
                )
              }}
            >
              {reviewing?.decision === "publish" ? "انتشار" : "رد مقاله"}
            </button>
          </>
        }
      >
        {reviewing ? (
          <div className="flex flex-col gap-4">
            <p className="font-bold">{reviewing.item.title}</p>
            {reviewing.decision === "publish" ? (
              <Field label="دسته‌بندی دسترسی" htmlFor="r-audience">
                <SelectField
                  id="r-audience"
                  value={reviewAudience}
                  options={audienceOptions}
                  onValueChange={setReviewAudience}
                />
              </Field>
            ) : null}
            <Field
              label={
                reviewing.decision === "publish"
                  ? "یادداشت برای نویسنده (اختیاری)"
                  : "دلیل رد (اختیاری؛ برای نویسنده ایمیل می‌شود)"
              }
              htmlFor="r-note"
            >
              <Textarea
                id="r-note"
                maxLength={500}
                rows={3}
                className="min-h-0"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
              />
            </Field>
            {reviewing.item.submittedBy ? (
              <p className="text-[12.5px] text-faint">نتیجه به ایمیل نویسنده ارسال می‌شود.</p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <ConfirmDelete
        open={!!removing}
        title={manage ? "حذف مقاله" : "پس گرفتن مقاله"}
        text={`«${removing?.title ?? ""}» و فایل PDF آن برای همیشه حذف می‌شوند.`}
        busy={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          const target = removing
          if (!target) return
          setRemoving(null)
          await run(
            () =>
              manage
                ? deleteArticle({ data: { id: target.id } })
                : withdrawMySubmission({ data: { id: target.id } }),
            `«${target.title}» حذف شد.`,
          )
        }}
      />
    </DashboardShell>
  )
}
