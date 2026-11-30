import { can } from "@/modules/access"
import type { SessionUser } from "@/modules/auth"
import { authNav, mainNav } from "@/modules/content"

import { Logo } from "./logo"
import { SignOutButton } from "./sign-out-button"

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

type SiteHeaderProps = Readonly<{ pathname?: string; currentUser?: SessionUser | null }>

/** 66px translucent sticky header with the old site's eight navigation items. */
export function SiteHeader({ pathname = "/", currentUser = null }: SiteHeaderProps) {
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
          {currentUser ? (
            <>
              {can(currentUser, "dashboard:access") ? (
                <a
                  href={currentUser.role === "researcher" ? "/admin/articles" : "/admin"}
                  className="icon-btn w-auto gap-1.5 px-3 text-meta font-bold"
                >
                  {currentUser.role === "researcher" ? "مقالات من" : "داشبورد"}
                </a>
              ) : (
                <span className="max-w-40 truncate text-meta font-bold text-body max-sm:hidden">
                  {currentUser.name}
                </span>
              )}
              <SignOutButton className="icon-btn w-auto px-3 text-meta" />
            </>
          ) : (
            <a
              href={authNav.href}
              className="icon-btn w-auto gap-1.5 px-3 text-meta font-bold max-sm:w-[38px] max-sm:px-0"
            >
              <span className="max-sm:sr-only">{authNav.label}</span>
            </a>
          )}
        </div>
      </div>
      <span className="read-progress" aria-hidden="true" />
    </header>
  )
}
