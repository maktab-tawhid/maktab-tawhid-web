import { createFileRoute } from "@tanstack/react-router"
import { Download, Lock } from "lucide-react"
import { useState } from "react"

import { PageHero } from "@/components/patterns/page-hero"
import { SectionHeading } from "@/components/patterns/section-heading"
import { formatFileSize, toFaDigits } from "@/lib/format"
import { mahdaviat } from "@/modules/content"
import { getJournalPage, type JournalIssueView } from "@/modules/content/journal.functions"

export const Route = createFileRoute("/mahdaviat")({
  head: () => ({ meta: [{ title: mahdaviat.documentTitle }] }),
  loader: () => getJournalPage({ data: {} }),
  component: MahdaviatPage,
})

const issueLabel = (n: number) => `شمارۀ مسلسل ${toFaDigits(n)}`
const loginHref = `/auth?redirect=${encodeURIComponent("/mahdaviat")}`

/**
 * Requirement §4: everyone reads the issue details; only members download.
 * Visitors see a "sign in to download" link instead of the PDF.
 */
function DownloadLink({
  issue,
  label,
  className,
}: Readonly<{ issue: JournalIssueView; label: string; className: string }>) {
  if (issue.pdfUrl) {
    return (
      <a href={issue.pdfUrl} className={className}>
        <Download className="size-4" aria-hidden="true" />
        {label}
        {issue.pdfSizeBytes ? ` (${formatFileSize(issue.pdfSizeBytes)})` : ""}
      </a>
    )
  }
  if (issue.hasPdf) {
    return (
      <a href={loginHref} className={className}>
        <Lock className="size-4" aria-hidden="true" />
        دانلود ویژهٔ اعضا — ورود
      </a>
    )
  }
  return null
}

function MahdaviatPage() {
  const { issues } = Route.useLoaderData()
  const [filter, setFilter] = useState("all")
  const [latest, ...older] = issues
  const archive = older.filter((i) => filter === "all" || i.topic === filter)

  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: mahdaviat.breadcrumb }]}
        title={mahdaviat.title}
        watermark="مهدویت"
      />

      {!latest ? (
        <p className="container-site section-gap text-body">شماره‌ای منتشر نشده است.</p>
      ) : (
        <section className="container-site section-gap">
          <div className="panel grid gap-8 p-8 md:grid-cols-[260px_1fr] max-sm:p-5">
            {latest.cover ? (
              <div className="hero-art-wrap self-start">
                <div className="hero-art aspect-[3/4]">
                  <img src={latest.cover} alt={latest.title} />
                </div>
              </div>
            ) : null}
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="chip mb-0">{mahdaviat.latest.label}</span>
                <span className="text-[12.5px] text-faint">تاریخ انتشار: {latest.dateLabel}</span>
              </div>
              <h2 className="mt-3 text-section">مجلۀ علمی مهدویت - {issueLabel(latest.number)}</h2>
              <p className="text-[14px] font-bold text-accent-ink">{latest.title}</p>
              <p className="mt-2 leading-[2.1] text-body">{latest.summary}</p>
              {latest.highlights.length ? (
                <>
                  <h3 className="mt-5 text-[15px]">{mahdaviat.latest.highlightsTitle}</h3>
                  <ul className="mt-2 flex flex-col gap-2">
                    {latest.highlights.map((h, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: admin-entered lines may repeat; order is fixed
                      <li key={i} className="flex gap-3 text-[14px] leading-[1.9]">
                        <span
                          className="mt-2.5 size-2 shrink-0 rotate-45 bg-gold"
                          aria-hidden="true"
                        />
                        {h}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-3">
                <DownloadLink
                  issue={latest}
                  label="دانلود مستقیم نسخۀ PDF"
                  className="btn-solid h-[46px] px-5"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {older.length ? (
        <section className="container-site section-gap">
          <SectionHeading title={mahdaviat.archiveTitle} watermark="آرشیو" />
          <fieldset
            className="m-0 min-w-0 border-0 p-0 tabs mb-6"
            aria-label={mahdaviat.archiveTitle}
          >
            {mahdaviat.filters.map((f) => (
              <button
                key={f.value}
                type="button"
                className="tab"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </fieldset>
          <div className="grid-3">
            {archive.map((is) => (
              <article key={is.id} className="pa-card">
                {is.cover ? (
                  <img
                    src={is.cover}
                    alt={is.title}
                    loading="lazy"
                    className="aspect-[16/9] w-full object-cover"
                  />
                ) : null}
                <div className="card-body">
                  <div className="flex items-center justify-between gap-2">
                    <span className="card-cat">{issueLabel(is.number)}</span>
                    <span className="text-[12px] text-faint">{is.dateLabel}</span>
                  </div>
                  <h3 className="card-title">{is.title}</h3>
                  <p className="mt-1.5 text-[12.75px] leading-[1.9] text-body">{is.summary}</p>
                  <div className="mt-auto translate-y-1">
                    <DownloadLink
                      issue={is}
                      label={mahdaviat.downloadLabel}
                      className="btn-more w-fit"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </>
  )
}
