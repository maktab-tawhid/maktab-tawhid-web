import { createFileRoute } from "@tanstack/react-router"
import { ArrowLeft, BookOpen, Download, GraduationCap, Network } from "lucide-react"

import { LiveClock } from "@/components/patterns/live-clock"
import { PrayerTimes } from "@/components/patterns/prayer-times"
import { SectionHeading } from "@/components/patterns/section-heading"
import { Input, Label, Textarea } from "@/components/ui/input"
import { toFaDigits } from "@/lib/format"
import { articleTopicLabels, home, prayer, site } from "@/modules/content"
import { getHomeContent } from "@/modules/content/home.functions"

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: site.title }] }),
  loader: () => getHomeContent({ data: {} }),
  component: HomePage,
})

function HomePage() {
  const { hero, about, journal, library, articles, register, contact } = home
  // Showcase items come from the dashboard-managed tables (milestone 3).
  const latest = Route.useLoaderData()
  const pointIcons = [GraduationCap, Network]

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="hero-in">
          <div className="slide">
            <div>
              <span className="chip mb-4" dir="ltr">
                {hero.eyebrow}
              </span>
              <h1 className="slide-title">{hero.title}</h1>
              <p className="slide-excerpt">{hero.lead}</p>
              <div className="mt-[22px] flex flex-wrap gap-3">
                <a href={hero.primary.href} className="btn-solid h-[46px] px-5">
                  {hero.primary.label}
                </a>
                <a href={hero.secondary.href} className="btn-cta">
                  {hero.secondary.label}
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="hero-art-wrap">
              <div className="hero-art">
                <img src={hero.image} alt={hero.imageAlt} />
              </div>
            </div>
          </div>
          <div className="mt-10">
            <LiveClock />
          </div>
        </div>
      </section>

      {/* About / academic path */}
      <section className="container-site section-gap">
        <SectionHeading eyebrow={about.eyebrow} title={about.title} watermark="سوانح" />
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <h3 className="text-[19px] leading-[1.9]">{about.subtitle}</h3>
            {about.paragraphs.map((p) => (
              <p key={p.slice(0, 24)} className="mt-3 text-body leading-[2.1]">
                {p}
              </p>
            ))}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {about.points.map((pt, i) => {
                const Icon = pointIcons[i] ?? BookOpen
                return (
                  <div
                    key={pt.title}
                    className="flex gap-3 rounded-card border border-line-soft bg-surface p-4 shadow-card"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-bubble-s bg-accent-soft text-accent-ink">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h4 className="text-[14.5px]">{pt.title}</h4>
                      <p className="text-[12.75px] leading-[1.9] text-body">{pt.text}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="hero-art-wrap">
            <div className="hero-art aspect-[4/3]">
              <img src={about.image} alt={about.imageAlt} loading="lazy" />
            </div>
          </div>
        </div>
      </section>

      {/* Weekly journal (accent band) */}
      <section className="band">
        <div className="container-site relative">
          <SectionHeading
            eyebrow={journal.eyebrow}
            title={journal.title}
            lead={journal.lead}
            watermark="مهدویت"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {latest.issues.map((is, i) => (
              <article key={is.id} className="pop-card flex flex-col">
                <div className="relative overflow-hidden rounded-[16px_16px_16px_4px]">
                  {is.cover ? (
                    <img
                      src={is.cover}
                      alt={is.title}
                      loading="lazy"
                      className="aspect-[3/4] w-full object-cover"
                    />
                  ) : (
                    <span className="block aspect-[3/4] w-full bg-tint-blue" aria-hidden="true" />
                  )}
                  {i === 0 ? (
                    <span className="chip absolute top-3 right-3 mb-0 bg-gold text-navy-2">
                      {journal.issues[0]?.badge}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col px-3 pt-3 pb-2">
                  <span className="card-cat">شمارۀ مسلسل {toFaDigits(is.number)}</span>
                  <h4 className="card-title">
                    <a href={`/mahdaviat/${is.number}`} className="card-link">
                      {is.title}
                    </a>
                  </h4>
                  <p className="card-lead line-clamp-3">{is.summary}</p>
                  <a href="/mahdaviat" className="btn-more mt-auto w-fit translate-y-1 pt-[7px]">
                    {i === 0 ? null : <Download className="size-3.5" aria-hidden="true" />}
                    {i === 0 ? journal.issues[0]?.link.label : journal.issues[1]?.link.label}
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Library */}
      <section className="container-site section-gap">
        <SectionHeading
          eyebrow={library.eyebrow}
          title={library.title}
          lead={library.lead}
          watermark="کتاب"
        />
        <div className="grid-3">
          {latest.books.map((b) => (
            <article key={b.id} className="b-card flex-row">
              {b.cover ? (
                <img
                  src={b.cover}
                  alt={b.title}
                  loading="lazy"
                  className="m-4 me-0 aspect-[2/3] w-24 shrink-0 self-start rounded-[4px_8px_8px_4px] bg-tint-blue object-cover shadow-card"
                />
              ) : null}
              <div className="card-body">
                <h4 className="card-title mt-0">
                  <a href="/library" className="card-link">
                    {b.title}
                  </a>
                </h4>
                <span className="card-meta mt-0">مؤلف: {b.author}</span>
                <p className="card-lead line-clamp-3">{b.summary}</p>
                <a
                  href={library.link.href}
                  className="mt-auto pt-2 text-[12.5px] font-bold text-accent-ink hover:underline"
                >
                  {library.link.label}
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Articles */}
      <section className="container-site section-gap">
        <SectionHeading
          eyebrow={articles.eyebrow}
          title={articles.title}
          watermark="پژوهش"
          href={articles.archive.href}
          hrefLabel={articles.archive.label}
        />
        <div className="grid-3">
          {latest.articles.map((a) => (
            <article key={a.id} className="b-card">
              <div className="card-body">
                <div className="flex items-center justify-between gap-2">
                  <span className="chip mb-0 px-3 py-0.5 text-[12px]">
                    {articleTopicLabels[a.topic]}
                  </span>
                  <span className="text-[12px] text-faint">{a.dateLabel}</span>
                </div>
                <h3 className="card-title mt-3">
                  <a href={`/articles/${a.id}`} className="card-link">
                    {a.title}
                  </a>
                </h3>
                <p className="card-lead line-clamp-3">{a.abstract}</p>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                  <span className="text-[12px] text-faint">{a.author}</span>
                  <a
                    href={`/articles/${a.id}`}
                    className="text-[12.5px] font-bold text-accent-ink hover:underline"
                  >
                    {articles.pdfLabel}
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Prayer times */}
      <section className="container-site section-gap">
        <div className="relative overflow-hidden rounded-bubble bg-linear-155 from-navy-1 to-navy-2 p-8 text-white max-sm:p-5">
          <span className="page-hero-word text-[140px]" aria-hidden="true">
            نماز
          </span>
          <div className="relative">
            <p className="text-[11px] font-bold tracking-[0.14em] text-gold" dir="ltr">
              <span className="block text-end">{home.prayer.eyebrow}</span>
            </p>
            <h2 className="mt-1 text-section text-white">{prayer.title}</h2>
            <p className="mb-6 text-[13.5px] text-white/75">{prayer.lead}</p>
            <PrayerTimes inverse />
          </div>
        </div>
      </section>

      {/* Researcher registration */}
      <section className="container-site section-gap">
        <div className="panel flex flex-wrap items-center justify-between gap-6 bg-tint-blue px-8 py-8">
          <div className="max-w-2xl">
            <h2 className="text-section">{register.title}</h2>
            <p className="mt-1 text-body">{register.text}</p>
          </div>
          <a href={register.cta.href} className="btn-solid h-12 px-6 text-[14.5px]">
            {register.cta.label}
          </a>
        </div>
      </section>

      {/* Contact */}
      <section className="container-site section-gap">
        <SectionHeading
          eyebrow={contact.eyebrow}
          title={contact.title}
          lead={contact.lead}
          watermark="مکاتبه"
        />
        <form className="panel grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="h-name">{contact.fields.name.label}</Label>
            <Input id="h-name" name="name" placeholder={contact.fields.name.placeholder} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="h-email">{contact.fields.email.label}</Label>
            <Input
              id="h-email"
              name="email"
              type="email"
              dir="ltr"
              placeholder={contact.fields.email.placeholder}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="h-subject">{contact.fields.subject.label}</Label>
            <Input id="h-subject" name="subject" placeholder={contact.fields.subject.placeholder} />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="h-message">{contact.fields.message.label}</Label>
            <Textarea
              id="h-message"
              name="message"
              placeholder={contact.fields.message.placeholder}
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-solid h-12 px-8 text-[14.5px]">
              {contact.submit}
            </button>
          </div>
        </form>
      </section>
    </>
  )
}
