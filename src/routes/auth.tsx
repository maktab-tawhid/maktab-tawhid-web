import { createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import { Logo } from "@/components/site/logo"
import { Input, Label } from "@/components/ui/input"
import { auth, site } from "@/modules/content"

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: auth.documentTitle }] }),
  component: AuthPage,
})

/** Standalone researcher portal: login / register forms + benefits panel. */
function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("login")

  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1.05fr]">
      {/* Forms */}
      <div className="flex flex-col bg-paper px-6 py-8 sm:px-12">
        <a href="/" className="text-[13px] font-bold text-accent-ink hover:underline">
          {auth.back}
        </a>
        <div className="mx-auto my-auto w-full max-w-[420px] py-10">
          <div className="mb-6 flex flex-col items-center gap-2">
            <Logo withText={false} />
            <span className="text-[18px] font-bold">{site.name}</span>
          </div>
          <div className="seg mb-6 flex w-full" role="tablist">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
                className="flex-1 justify-center"
              >
                {auth.tabs[m]}
              </button>
            ))}
          </div>

          {mode === "login" ? (
            <form className="panel flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="l-email">{auth.login.email.label}</Label>
                <Input id="l-email" name="email" type="email" dir="ltr" placeholder={auth.login.email.placeholder} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="l-password">{auth.login.password.label}</Label>
                  <a href="#" className="text-[12px] text-accent-ink hover:underline">
                    {auth.login.forgot}
                  </a>
                </div>
                <Input
                  id="l-password"
                  name="password"
                  type="password"
                  dir="ltr"
                  placeholder={auth.login.password.placeholder}
                  required
                />
              </div>
              <label className="flex items-center gap-2 text-[13px]">
                <input type="checkbox" name="remember" className="size-4 accent-accent" />
                {auth.login.remember}
              </label>
              <button type="submit" className="btn-solid h-12 justify-center text-[14.5px]">
                {auth.login.submit}
              </button>
            </form>
          ) : (
            <form className="panel flex flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-name">{auth.register.name.label}</Label>
                <Input id="r-name" name="name" placeholder={auth.register.name.placeholder} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-email">{auth.register.email.label}</Label>
                <Input id="r-email" name="email" type="email" dir="ltr" placeholder={auth.register.email.placeholder} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-password">{auth.register.password.label}</Label>
                <Input
                  id="r-password"
                  name="password"
                  type="password"
                  dir="ltr"
                  placeholder={auth.register.password.placeholder}
                  required
                />
              </div>
              <label className="flex items-start gap-2 text-[13px] leading-[1.9]">
                <input type="checkbox" required className="mt-1.5 size-4 shrink-0 accent-accent" />
                {auth.register.terms}
              </label>
              <button type="submit" className="btn-solid h-12 justify-center text-[14.5px]">
                {auth.register.submit}
              </button>
            </form>
          )}
        </div>
        <p className="text-center text-[12px] text-faint">{auth.footnote}</p>
      </div>

      {/* Benefits */}
      <aside className="relative flex flex-col justify-center overflow-hidden bg-linear-155 from-navy-1 to-navy-2 px-8 py-14 text-white sm:px-14">
        <span className="page-hero-word" aria-hidden="true">
          پژوهش
        </span>
        <div className="relative max-w-lg">
          <p className="text-[11px] font-bold tracking-[0.14em] text-gold" dir="ltr">
            <span className="block text-end">{auth.aside.eyebrow}</span>
          </p>
          <h1 className="mt-1 text-[32px] leading-[1.6] text-white max-sm:text-[26px]">{auth.aside.title}</h1>
          <p className="mt-3 leading-[2] text-white/78">{auth.aside.lead}</p>
          <ul className="mt-5 flex flex-col gap-3">
            {auth.aside.benefits.map((b) => (
              <li key={b} className="flex gap-3 leading-[1.9]">
                <span className="mt-2.5 size-2 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
          <p className="mt-8 font-calligraphy text-[24px] leading-[1.9] text-gold">{auth.aside.verse}</p>
          <p className="mt-8 text-[12px] text-white/55">{auth.aside.unit}</p>
        </div>
      </aside>
    </div>
  )
}
