import { footer } from "@/modules/content"

import { FooterScene } from "./footer-scene"
import { Logo } from "./logo"

/** Night-scene footer carrying the old site's footer content verbatim. */
export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div className="foot-in">
        <div>
          <div className="flex items-center gap-3">
            <Logo inverse withText={false} />
            <h4 className="m-0! after:hidden!">{footer.title}</h4>
          </div>
          <p className="foot-about">{footer.about}</p>
        </div>

        <div>
          <h4>{footer.quickLinksTitle}</h4>
          <nav className="foot-links" aria-label={footer.quickLinksTitle}>
            {footer.quickLinks.map((l) => (
              <a key={l.label} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
        </div>

        <div>
          <h4>{footer.supportTitle}</h4>
          <nav className="foot-links" aria-label={footer.supportTitle}>
            {footer.supportLinks.map((l) => (
              <a key={l.label} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
          <p className="text-[13px]">{footer.emailLine}</p>
        </div>
      </div>

      <FooterScene />

      <div className="foot-bar">
        <div className="foot-bar-in">
          <span>{footer.copyright}</span>
          <nav className="foot-legal" aria-label="قوانین">
            {footer.legal.map((l) => (
              <a key={l.label} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}
