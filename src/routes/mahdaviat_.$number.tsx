import { createFileRoute, notFound } from "@tanstack/react-router"
import { ArrowLeft, ArrowRight, Download, Lock } from "lucide-react"

import { PageHero } from "@/components/patterns/page-hero"
import { PdfReader } from "@/components/patterns/pdf-reader"
import { formatFileSize, toFaDigits } from "@/lib/format"
import { journalTopicLabels, mahdaviat } from "@/modules/content"
import { getJournalIssue } from "@/modules/content/journal.functions"

/**
 * One journal issue with its online reader (requirement §4): everyone reads
 * it in the page, members also download the PDF.
 */
export const Route = createFileRoute("/mahdaviat_/$number")({
  loader: async ({ params }) => {
    if (!/^\d{1,4}$/.test(params.number)) throw notFound()
    const page = await getJournalIssue({ data: { number: Number(params.number) } })
    if (!page) throw notFound()
    return page
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.issue.title} — شمارۀ ${toFaDigits(loaderData.issue.number)} | مکتب توحید`
          : mahdaviat.documentTitle,
      },
    ],
  }),
  component: IssuePage,
})

function IssuePage() {
  const { issue, readUrl, canDownload, newer, older } = Route.useLoaderData()
  const label = `شمارۀ مسلسل ${toFaDigits(issue.number)}`

  return (
    <>
      <PageHero
        breadcrumb={[
          { href: "/", label: "صفحه اصلی" },
          { href: "/mahdaviat", label: mahdaviat.breadcrumb },
          { label },
        ]}
        kicker={label}
        title={issue.title}
        watermark="مهدویت"
      />

      <div className="container-site section-gap grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {readUrl ? (
            <PdfReader url={readUrl} title={issue.title} />
          ) : (
            <p className="panel p-8 text-body">نسخهٔ PDF این شماره هنوز بارگذاری نشده است.</p>
          )}
          <nav aria-label="شماره‌های دیگر" className="mt-6 flex flex-wrap justify-between gap-3">
            {newer ? (
              <a href={`/mahdaviat/${newer}`} className="btn-more">
                <ArrowRight className="size-3.5" aria-hidden="true" />
                شمارۀ {toFaDigits(newer)}
              </a>
            ) : (
              <span />
            )}
            {older ? (
              <a href={`/mahdaviat/${older}`} className="btn-more">
                شمارۀ {toFaDigits(older)}
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </nav>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="panel flex flex-col gap-3 p-5">
            {issue.cover ? (
              <img
                src={issue.cover}
                alt={issue.title}
                className="aspect-[3/4] w-full rounded-[12px_12px_12px_4px] object-cover"
              />
            ) : null}
            <p className="text-[12.5px] text-faint">
              تاریخ انتشار: {issue.dateLabel} · {journalTopicLabels[issue.topic]}
            </p>
            <p className="text-[13.5px] leading-[2] text-body">{issue.summary}</p>
            {issue.highlights.length ? (
              <>
                <h2 className="text-[14px]">{mahdaviat.latest.highlightsTitle}</h2>
                <ul className="flex flex-col gap-2">
                  {issue.highlights.map((h, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: admin-entered lines may repeat; order is fixed
                    <li key={i} className="flex gap-2.5 text-[13px] leading-[1.9]">
                      <span
                        className="mt-2 size-1.5 shrink-0 rotate-45 bg-gold"
                        aria-hidden="true"
                      />
                      {h}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>

          {issue.hasPdf ? (
            <div className="panel flex flex-col gap-2 p-5">
              {canDownload && issue.pdfUrl ? (
                <a href={issue.pdfUrl} className="btn-solid h-11 justify-center">
                  <Download className="size-4" aria-hidden="true" />
                  {mahdaviat.downloadLabel}
                  {issue.pdfSizeBytes ? ` (${formatFileSize(issue.pdfSizeBytes)})` : ""}
                </a>
              ) : (
                <>
                  <p className="flex items-center gap-2 text-[13px] text-body">
                    <Lock className="size-4 shrink-0 text-accent-ink" aria-hidden="true" />
                    دانلود نسخهٔ PDF ویژهٔ اعضای ثبت‌نام‌شده است.
                  </p>
                  <a
                    href={`/auth?redirect=${encodeURIComponent(`/mahdaviat/${issue.number}`)}`}
                    className="btn-more justify-center"
                  >
                    ورود / ثبت‌نام
                  </a>
                </>
              )}
            </div>
          ) : null}
        </aside>
      </div>
    </>
  )
}
