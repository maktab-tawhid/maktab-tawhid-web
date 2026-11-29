import { ChevronLeft } from "lucide-react"
import type { ReactNode } from "react"

type Crumb = Readonly<{ href?: string; label: string }>

type PageHeroProps = Readonly<{
  breadcrumb?: readonly Crumb[]
  kicker?: string
  title: string
  lead?: string
  stats?: string
  /** Large calligraphic watermark (200px). Decorative only. */
  watermark?: string
  art?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}>

/** Navy section hero shared by every inner page (3danet .pm-hero anatomy). */
export function PageHero({
  breadcrumb,
  kicker,
  title,
  lead,
  stats,
  watermark,
  art,
  actions,
  children,
}: PageHeroProps) {
  return (
    <section className="page-hero">
      {watermark ? (
        <span className="page-hero-word" aria-hidden="true">
          {watermark}
        </span>
      ) : null}
      <div className="container-site">
        <div className={art ? "page-hero-row" : "relative z-1"}>
          <div>
            {breadcrumb?.length ? (
              <nav aria-label="مسیر صفحه" className="mb-3 text-[12.5px] text-white/60">
                <ol className="flex flex-wrap items-center gap-1.5">
                  {breadcrumb.map((c, i) => (
                    <li key={c.label} className="inline-flex items-center gap-1.5">
                      {i > 0 ? <ChevronLeft className="size-3" aria-hidden="true" /> : null}
                      {c.href ? (
                        <a href={c.href} className="hover:text-white">
                          {c.label}
                        </a>
                      ) : (
                        <span aria-current="page" className="text-white/85">
                          {c.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
            {kicker ? <p className="page-hero-kicker">{kicker}</p> : null}
            <h1>{title}</h1>
            {lead ? <p className="page-hero-lead">{lead}</p> : null}
            {stats ? <p className="page-hero-stats">{stats}</p> : null}
            {actions ? <div className="mt-6 flex flex-wrap gap-3">{actions}</div> : null}
            {children}
          </div>
          {art ? <div className="relative min-w-0">{art}</div> : null}
        </div>
      </div>
    </section>
  )
}
