import { createFileRoute, notFound } from "@tanstack/react-router"
import { Download, Lock, Quote } from "lucide-react"
import { useState } from "react"

import { CitationModal } from "@/components/patterns/citation-modal"
import { PageHero } from "@/components/patterns/page-hero"
import { FormSent, Honeypot, usePublicForm } from "@/components/patterns/public-form"
import { Input, Textarea } from "@/components/ui/input"
import { formatFileSize, formatSolarHijri, toFaDigits } from "@/lib/format"
import { articleStatusLabels, articles, articleTopicLabels, paragraphs } from "@/modules/content"
import { type ArticleDetail, getArticle } from "@/modules/content/articles.functions"
import {
  listArticleComments,
  type PublicComment,
  submitComment,
} from "@/modules/messages/messages.functions"

export const Route = createFileRoute("/articles/$id")({
  loader: async ({ params }) => {
    if (!/^\d{1,9}$/.test(params.id)) throw notFound()
    const result = await getArticle({ data: { id: Number(params.id) } })
    if (result.status === "not-found") throw notFound()
    const comments =
      result.status === "ok" && result.article.status === "published"
        ? await listArticleComments({ data: { articleId: result.article.id } })
        : []
    return { ...result, comments }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title:
          loaderData?.status === "ok"
            ? `${loaderData.article.title} | مکتب توحید`
            : articles.documentTitle,
      },
    ],
  }),
  component: ArticleRoute,
})

function ArticleRoute() {
  const result = Route.useLoaderData()
  const { id } = Route.useParams()
  if (result.status === "ok") return <ArticlePage a={result.article} comments={result.comments} />
  // Requirement §4: members-only articles are not shown to visitors.
  return (
    <>
      <PageHero
        breadcrumb={[
          { href: "/", label: "صفحه اصلی" },
          { href: "/articles", label: articles.detail.breadcrumb },
        ]}
        title="مقالهٔ ویژهٔ اعضا"
        watermark="پژوهش"
      />
      <div className="container-site section-gap">
        <div className="panel mx-auto flex max-w-lg flex-col items-center gap-4 p-8 text-center">
          <span className="grid size-12 place-items-center rounded-bubble-s bg-accent-soft text-accent-ink">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="leading-[2] text-body">
            این مقاله فقط برای اعضای ثبت‌نام‌شدهٔ پایگاه قابل مشاهده است.
          </p>
          <a
            href={`/auth?redirect=${encodeURIComponent(`/articles/${id}`)}`}
            className="btn-solid h-11 px-6"
          >
            ورود / ثبت‌نام
          </a>
        </div>
      </div>
    </>
  )
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n)}...` : s
}

function ArticlePage({ a, comments }: Readonly<{ a: ArticleDetail; comments: PublicComment[] }>) {
  const d = articles.detail
  const [cite, setCite] = useState(false)

  return (
    <>
      <PageHero
        breadcrumb={[
          { href: "/", label: "صفحه اصلی" },
          { href: "/articles", label: d.breadcrumb },
          { label: truncate(a.title, 40) },
        ]}
        kicker={articleTopicLabels[a.topic]}
        title={a.title}
        watermark="پژوهش"
      >
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-white/70">
          <span>
            {d.authorPrefix}
            {a.author}
          </span>
          <span aria-hidden="true">•</span>
          <span>
            {d.datePrefix}
            {a.dateLabel}
          </span>
          <span aria-hidden="true">•</span>
          <span>
            {d.viewsPrefix}
            {toFaDigits(a.views)}
            {d.viewsSuffix}
          </span>
        </p>
      </PageHero>

      <div className="container-site section-gap grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {a.status !== "published" ? (
            <p className="mb-4 rounded-s border border-gold/40 bg-tint-sand px-4 py-3 text-[13px] text-body">
              پیش‌نمایش — وضعیت: {articleStatusLabels[a.status]}. این مقاله هنوز برای بازدیدکنندگان
              نمایش داده نمی‌شود.
            </p>
          ) : null}
          <article className="panel p-8 max-sm:p-5">
            <h2 className="text-[15px]" dir="auto">
              {d.abstractLabel}
            </h2>
            <p className="mt-2 rounded-s bg-tint-sand p-4 leading-[2.1] text-body">{a.abstract}</p>
            <div className="prose-read mt-6 max-w-none">
              {paragraphs(a.body).map((p, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: paragraphs are static text in order
                <p key={i}>{p}</p>
              ))}
            </div>
          </article>

          {a.status === "published" ? <Comments articleId={a.id} comments={comments} /> : null}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="panel p-5">
            <h4 className="text-[15px]">{a.author}</h4>
            <p className="text-[12.5px] text-faint">{d.authorRole}</p>
          </div>
          <div className="panel flex flex-col gap-3 p-5">
            <h4 className="text-[15px]">{d.downloadTitle}</h4>
            {a.pdfUrl ? (
              <a href={a.pdfUrl} className="btn-solid h-11 justify-center">
                <Download className="size-4" aria-hidden="true" />
                {d.downloadLabel}
                {a.pdfSizeBytes ? ` (${formatFileSize(a.pdfSizeBytes)})` : ""}
              </a>
            ) : (
              <p className="text-[12.5px] text-faint">نسخهٔ PDF برای این مقاله بارگذاری نشده است.</p>
            )}
            <button
              type="button"
              className="btn-cta cursor-pointer justify-center bg-transparent"
              onClick={() => setCite(true)}
            >
              <Quote className="size-4" aria-hidden="true" />
              {d.citeLabel}
            </button>
          </div>
        </aside>
      </div>

      <CitationModal
        article={cite ? { author: a.author, title: a.title, date: a.dateLabel } : null}
        onClose={() => setCite(false)}
        short
      />
    </>
  )
}

/** Initials for the avatar circle, e.g. "علی احمدی" → "ع‌ا". */
function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join("\u200c")
}

/**
 * Approved comments and the comment form. New comments wait for an admin's
 * approval in the dashboard inbox (scope default G11).
 */
function Comments({
  articleId,
  comments,
}: Readonly<{ articleId: number; comments: PublicComment[] }>) {
  const d = articles.detail
  const { state, error, ready, onSubmit, reset } = usePublicForm((f, antiSpam) =>
    submitComment({
      data: {
        articleId,
        name: f.name ?? "",
        email: f.email ?? "",
        message: f.message ?? "",
        ...antiSpam,
      },
    }),
  )

  return (
    <section className="panel mt-6 p-8 max-sm:p-5" aria-labelledby="comments-title">
      <h3 id="comments-title" className="text-[17px]">
        {d.commentsTitle}
        {comments.length ? ` (${toFaDigits(comments.length)})` : ""}
      </h3>
      {comments.length ? (
        <ul className="mt-4 flex flex-col gap-4">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 rounded-card bg-paper p-4">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-[13px] font-bold text-accent-ink"
                aria-hidden="true"
              >
                {initials(c.name)}
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold">
                  {c.name}{" "}
                  <span className="ms-2 text-[12px] font-normal text-faint">
                    {formatSolarHijri(new Date(c.createdAt))}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-[2] text-body">
                  {c.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[13px] text-faint">هنوز دیدگاهی ثبت نشده است.</p>
      )}

      {state === "sent" ? (
        <div className="mt-6">
          <FormSent onAgain={reset}>
            دیدگاه شما ثبت شد و پس از تأیید مدیر نمایش داده می‌شود.
          </FormSent>
        </div>
      ) : (
        <form method="post" onSubmit={onSubmit} className="relative mt-6 grid gap-3 sm:grid-cols-2">
          <h4 className="text-[14.5px] sm:col-span-2">{d.commentFormTitle}</h4>
          <Honeypot />
          {error ? (
            <p
              role="alert"
              className="rounded-s bg-danger-soft px-4 py-3 text-[13px] text-danger sm:col-span-2"
            >
              {error}
            </p>
          ) : null}
          <Input
            name="name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            aria-label={d.commentFields.name}
            placeholder={d.commentFields.name}
          />
          <Input
            name="email"
            type="email"
            dir="ltr"
            required
            maxLength={191}
            autoComplete="email"
            aria-label={d.commentFields.email}
            placeholder={d.commentFields.email}
          />
          <Textarea
            name="message"
            required
            minLength={5}
            maxLength={3000}
            aria-label={d.commentFields.message}
            placeholder={d.commentFields.message}
            className="sm:col-span-2"
          />
          <p className="text-[12px] text-faint sm:col-span-2">
            ایمیل شما نمایش داده نمی‌شود. دیدگاه‌ها پس از تأیید منتشر می‌شوند.
          </p>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={!ready || state === "sending"}
              className="btn-solid h-11 px-6"
            >
              {state === "sending" ? "در حال ارسال…" : d.commentSubmit}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
