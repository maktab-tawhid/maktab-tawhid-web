import { UserRound } from "lucide-react"

import { authNav, mainNav } from "@/modules/content"

import { Logo } from "./logo"

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

/** 66px translucent sticky header with the old site's eight navigation items. */
export function SiteHeader({ pathname = "/" }: Readonly<{ pathname?: string }>) {
  return (
    <header className="site-top">
      <div className="site-top-in">
        <Logo />
        <nav className="site-nav" aria-label="ناوبری اصلی">
          {mainNav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="site-actions">
          <a
            href={authNav.href}
            className="icon-btn w-auto gap-1.5 px-3 text-meta font-bold max-sm:w-[38px] max-sm:px-0"
          >
            <UserRound className="size-[18px]" aria-hidden="true" />
            <span className="max-sm:sr-only">{authNav.label}</span>
          </a>
        </div>
      </div>
      <span className="read-progress" aria-hidden="true" />
    </header>
  )
}
