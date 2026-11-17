import { createRootRoute, HeadContent, Outlet, Scripts, useRouterState } from "@tanstack/react-router"
import type { ReactNode } from "react"

import { ChatWidget } from "@/components/site/chat-widget"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { DirectionProvider } from "@/components/ui/direction"
import { site } from "@/modules/content"
import "@/styles.css"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: site.title },
      { name: "theme-color", content: "#0c2740" },
    ],
    links: [
      { rel: "icon", href: site.logo },
      {
        rel: "preload",
        href: "/fonts/KalamehWebFaNum-Bold.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/KalamehWebFaNum-Medium.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
  }),
  component: RootComponent,
})

/** Pages rendered without the site chrome (the old /auth page was standalone). */
const BARE_PATHS = new Set(["/auth"])

function RootComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const bare = BARE_PATHS.has(pathname)

  return (
    <RootDocument>
      {bare ? (
        <Outlet />
      ) : (
        <>
          <SiteHeader pathname={pathname} />
          <main id="main">
            <Outlet />
          </main>
          <SiteFooter />
          <ChatWidget />
        </>
      )}
    </RootDocument>
  )
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fa-AF" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        <DirectionProvider direction="rtl">
          <div className="app-root">{children}</div>
        </DirectionProvider>
        <Scripts />
      </body>
    </html>
  )
}
