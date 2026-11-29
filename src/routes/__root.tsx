import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router"
import type { ReactNode } from "react"

import { ChatWidget } from "@/components/site/chat-widget"
import { LinkInterceptor } from "@/components/site/link-interceptor"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { DirectionProvider } from "@/components/ui/direction"
import { getCurrentUser } from "@/modules/auth/session.functions"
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
      // Body text weight; without this preload it arrives late and the fallback font shows first.
      {
        rel: "preload",
        href: "/fonts/KalamehWebFaNum-Regular.woff",
        as: "font",
        type: "font/woff",
        crossOrigin: "anonymous",
      },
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
  // The signed-in user (or null) is available to every route through context.
  beforeLoad: async () => ({ currentUser: await getCurrentUser({ data: {} }) }),
  component: RootComponent,
})

/** Pages rendered without the public site chrome: the standalone /auth page and the dashboard. */
function isBare(pathname: string) {
  return (
    pathname === "/auth" ||
    pathname.startsWith("/auth/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  )
}

function RootComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { currentUser } = Route.useRouteContext()
  const bare = isBare(pathname)

  return (
    <RootDocument>
      {bare ? (
        <Outlet />
      ) : (
        <>
          <SiteHeader pathname={pathname} currentUser={currentUser} />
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
          <LinkInterceptor />
        </DirectionProvider>
        <Scripts />
      </body>
    </html>
  )
}
