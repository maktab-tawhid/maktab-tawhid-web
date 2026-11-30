import { createFileRoute } from "@tanstack/react-router"
import { BookOpen, Download, Lock, Search } from "lucide-react"
import { useState } from "react"

import { Modal } from "@/components/patterns/modal"
import { PageHero } from "@/components/patterns/page-hero"
import { toFaDigits } from "@/lib/format"
import { library } from "@/modules/content"
import { type BookView, getLibraryPage } from "@/modules/content/books.functions"

export const Route = createFileRoute("/library")({
  head: () => ({ meta: [{ title: library.documentTitle }] }),
  loader: () => getLibraryPage({ data: {} }),
  component: LibraryPage,
})

function Cover({ book, className }: Readonly<{ book: BookView; className: string }>) {
  return book.cover ? (
    <img src={book.cover} alt={book.title} loading="lazy" className={className} />
  ) : (
    <span className={`${className} grid place-items-center text-accent-ink`} aria-hidden="true">
      <BookOpen className="size-6" />
    </span>
  )
}

function LibraryPage() {
  const { books: all, hiddenMembersOnly } = Route.useLoaderData()
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("all")
  const [open, setOpen] = useState<BookView | null>(null)

  const featured = all.find((b) => b.featured) ?? all[0]
  const q = query.trim()
  const books = all.filter(
    (b) =>
      (filter === "all" || b.topic === filter) &&
      (!q || b.title.includes(q) || b.author.includes(q)),
  )

  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: library.breadcrumb }]}
        title={library.title}
        watermark="کتابخانه"
      />

      {/* Featured book */}
      {featured ? (
        <section className="container-site section-gap">
          <div className="panel grid gap-8 p-8 md:grid-cols-[220px_1fr] max-sm:p-5">
            <Cover
              book={featured}
              className="aspect-[2/3] w-full max-w-[220px] rounded-[6px_12px_12px_6px] bg-tint-blue object-cover shadow-up"
            />
            <div>
              <span className="chip">{library.featured.label}</span>
              <p className="text-[12.5px] text-faint">
                {library.authorPrefix}
                {featured.author}
              </p>
              <h2 className="mt-1 text-section">{featured.title}</h2>
              <p className="text-[13px] text-accent-ink">{library.featured.department}</p>
              <p className="mt-3 leading-[2.1] text-body">{featured.summary}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {featured.pdfUrl ? (
                  <a href={featured.pdfUrl} className="btn-solid h-[46px] px-5">
                    <Download className="size-4" aria-hidden="true" />
                    {library.featured.download}
                  </a>
                ) : null}
                <button
                  type="button"
                  className="btn-cta cursor-pointer bg-transparent"
                  onClick={() => setOpen(featured)}
                >
                  {library.featured.summary}
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Catalogue */}
      <section className="container-site section-gap">
        <div className="tools">
          <label className="search-field">
            <Search className="size-[18px] shrink-0" aria-hidden="true" />
            <span className="sr-only">{library.searchPlaceholder}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={library.searchPlaceholder}
            />
          </label>
        </div>
        {hiddenMembersOnly > 0 ? (
          <p className="mt-5 flex flex-wrap items-center gap-2 rounded-s border border-line bg-surface px-4 py-3 text-[13px] text-body">
            <Lock className="size-4 shrink-0 text-accent-ink" aria-hidden="true" />
            {toFaDigits(hiddenMembersOnly)} کتاب مکتبی ویژهٔ اعضای ثبت‌نام‌شده است.
            <a
              href={`/auth?redirect=${encodeURIComponent("/library")}`}
              className="font-bold text-accent-ink hover:underline"
            >
              ورود / ثبت‌نام
            </a>
          </p>
        ) : null}
        <fieldset className="m-0 min-w-0 border-0 p-0 tabs mt-5 mb-6" aria-label="دسته‌بندی کتب">
          {library.filters.map((f) => (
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
          {books.map((b) => (
            <article key={b.id} className="pa-card flex-row">
              <Cover
                book={b}
                className="m-4 me-0 aspect-[2/3] w-24 shrink-0 self-start rounded-[4px_8px_8px_4px] bg-tint-blue object-cover shadow-card"
              />
              <div className="card-body">
                <h3 className="card-title mt-0">
                  {/* No book page: the whole card opens the book's summary. */}
                  <button
                    type="button"
                    className="card-link text-start font-[inherit]"
                    onClick={() => setOpen(b)}
                  >
                    {b.title}
                  </button>
                </h3>
                {b.audience === "maktabi" ? (
                  <span className="w-fit rounded-pill bg-navy-2 px-2 py-0.5 text-[11px] font-bold text-white">
                    مکتبی · ویژهٔ اعضا
                  </span>
                ) : null}
                <span className="card-meta mt-0">
                  {library.authorPrefix}
                  {b.author}
                </span>
                <p className="card-lead line-clamp-3">{b.summary}</p>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
                  <button
                    type="button"
                    className="btn-more cursor-pointer py-1"
                    onClick={() => setOpen(b)}
                  >
                    {library.summaryButton}
                  </button>
                  {b.pdfUrl ? (
                    <a
                      href={b.pdfUrl}
                      className="text-[12.5px] font-bold text-accent-ink hover:underline"
                    >
                      {library.downloadButton}
                    </a>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        title={library.dialogTitle}
        closeLabel={library.dialogClose}
      >
        {open ? (
          <>
            <h4 className="text-[17px]">{open.title}</h4>
            <p className="mt-2 leading-[2.1] text-body">{open.summary}</p>
          </>
        ) : null}
      </Modal>
    </>
  )
}
