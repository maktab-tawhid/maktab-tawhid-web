import type { ReactNode } from "react"

import { auth, site } from "@/modules/content"

import { Logo } from "./logo"

/** Centered single-card frame for the forgot / reset password pages. */
export function AuthCard({
  title,
  lead,
  children,
}: Readonly<{ title: string; lead?: string; children: ReactNode }>) {
  return (
    <div className="flex min-h-svh flex-col bg-paper px-6 py-8 sm:px-12">
      <a href="/" className="text-[13px] font-bold text-accent-ink hover:underline">
        {auth.back}
      </a>
      <main className="mx-auto my-auto w-full max-w-[440px] py-10">
        <div className="mb-6 flex flex-col items-center gap-2">
          <Logo withText={false} />
          <span className="text-[18px] font-bold">{site.name}</span>
        </div>
        <div className="panel flex flex-col gap-4">
          <div>
            <h1 className="text-[20px] leading-[1.7]">{title}</h1>
            {lead ? <p className="mt-1 text-[13.5px] leading-[2] text-body">{lead}</p> : null}
          </div>
          {children}
        </div>
      </main>
      <p className="text-center text-[12px] text-faint">{auth.footnote}</p>
    </div>
  )
}

/** Shared alert line for auth forms. */
export function AuthAlert({
  tone,
  children,
}: Readonly<{ tone: "error" | "ok"; children: ReactNode }>) {
  return tone === "error" ? (
    <p
      role="alert"
      className="rounded-s border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger"
    >
      {children}
    </p>
  ) : (
    <p
      role="status"
      className="rounded-s border border-ok/30 bg-ok-soft px-4 py-3 text-[13.5px] leading-[2] text-ok"
    >
      {children}
    </p>
  )
}
