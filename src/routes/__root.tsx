import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router"
import type { ReactNode } from "react"

import { DirectionProvider } from "@/components/ui/direction"
import "@/styles.css"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "مکتب توحید" },
      {
        name: "description",
        content: "وب‌سایت رسمی و سامانه نشر محتوای مکتب توحید",
      },
      { name: "theme-color", content: "#173f35" },
    ],
    links: [
      {
        rel: "preload",
        href: "/fonts/samim-regular.ttf",
        as: "font",
        type: "font/ttf",
        crossOrigin: "anonymous",
      },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  return (
    <RootDocument>
      <Outlet />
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
