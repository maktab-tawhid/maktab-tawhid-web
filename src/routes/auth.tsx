import { createFileRoute, redirect } from "@tanstack/react-router"
import { type FormEvent, useState } from "react"

import { Logo } from "@/components/site/logo"
import { Checkbox } from "@/components/ui/checkbox"
import { Input, Label, PasswordInput } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { homePathFor, type SignupRole, signupRoles } from "@/modules/access"
import { safeRedirect, toSessionUser } from "@/modules/auth"
import { authClient } from "@/modules/auth/auth-client"
import { getCurrentUser } from "@/modules/auth/session.functions"
import { auth, site } from "@/modules/content"

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: auth.documentTitle }] }),
  // `redirect` brings a member back to what they asked for (e.g. a members-only PDF).
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const target = safeRedirect(search.redirect)
    return target ? { redirect: target } : {}
  },
  // Already signed in → go where this user belongs.
  beforeLoad: async ({ search }) => {
    const current = await getCurrentUser({ data: {} })
    if (current) {
      const target = search.redirect ?? homePathFor(current)
      // File downloads are server routes, not pages: leave the app to fetch them.
      throw redirect({ href: target, reloadDocument: target.startsWith("/api/") })
    }
  },
  component: AuthPage,
})

type ErrorKey = keyof typeof auth.errors

function messageFor(error: { code?: string; message?: string } | null | undefined): string {
  const key = (error?.code ?? error?.message ?? "") as ErrorKey
  return auth.errors[key] ?? auth.errors.generic
}

function field(form: HTMLFormElement, name: string): string {
  const value = new FormData(form).get(name)
  return typeof value === "string" ? value.trim() : ""
}

/** Standalone researcher portal: login / register forms + benefits panel. */
function AuthPage() {
  const search = Route.useSearch()
  const [mode, setMode] = useState<"login" | "register">("login")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [registered, setRegistered] = useState(false)
  const [role, setRole] = useState<SignupRole>("researcher")

  function switchMode(next: "login" | "register") {
    setMode(next)
    setError(null)
    setRegistered(false)
  }

  async function onLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setError(null)
    const { data, error: err } = await authClient.signIn.email({
      email: field(form, "email"),
      password: new FormData(form).get("password")?.toString() ?? "",
      rememberMe: new FormData(form).get("remember") === "on",
    })
    setBusy(false)
    if (err || !data) {
      setError(messageFor(err))
      return
    }
    const user = toSessionUser(data.user as unknown as Record<string, unknown>)
    // Full navigation so the root route re-reads the session cookie.
    window.location.assign(search.redirect ?? homePathFor(user))
  }

  async function onRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setError(null)
    const { error: err } = await authClient.signUp.email({
      name: field(form, "name"),
      email: field(form, "email"),
      password: new FormData(form).get("password")?.toString() ?? "",
      role,
    })
    setBusy(false)
    if (err) {
      setError(messageFor(err))
      return
    }
    form.reset()
    setRegistered(true)
  }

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
                onClick={() => switchMode(m)}
                className="flex-1 justify-center"
              >
                {auth.tabs[m]}
              </button>
            ))}
          </div>

          {error ? (
            <p
              role="alert"
              className="mb-4 rounded-s border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger"
            >
              {error}
            </p>
          ) : null}

          {mode === "login" ? (
            <form className="panel flex flex-col gap-4" onSubmit={onLogin}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="l-email">{auth.login.email.label}</Label>
                <Input
                  id="l-email"
                  name="email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  placeholder={auth.login.email.placeholder}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="l-password">{auth.login.password.label}</Label>
                  <a href="/auth/forgot" className="text-[12px] text-accent-ink hover:underline">
                    {auth.login.forgot}
                  </a>
                </div>
                <PasswordInput
                  id="l-password"
                  name="password"
                  autoComplete="current-password"
                  placeholder={auth.login.password.placeholder}
                  required
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                <Checkbox name="remember" />
                {auth.login.remember}
              </label>
              <button
                type="submit"
                disabled={busy}
                className="btn-solid h-12 justify-center text-[14.5px] disabled:opacity-60"
              >
                {busy ? auth.pending : auth.login.submit}
              </button>
            </form>
          ) : registered ? (
            <div
              role="status"
              className="panel border-ok/30 bg-ok-soft text-[14px] leading-[2] text-ok"
            >
              {auth.register.success}
            </div>
          ) : (
            <form className="panel flex flex-col gap-4" onSubmit={onRegister}>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-meta font-bold text-ink">
                  {auth.register.roleLabel}
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {signupRoles.map((r) => (
                    <label
                      key={r}
                      className={cn(
                        "flex cursor-pointer flex-col gap-0.5 rounded-s border-[1.5px] px-3 py-2.5 transition-colors",
                        role === r
                          ? "border-accent bg-accent-soft"
                          : "border-line bg-paper hover:border-accent/50",
                      )}
                    >
                      <span className="flex items-center gap-2 text-[14px] font-bold">
                        <input
                          type="radio"
                          name="role"
                          value={r}
                          checked={role === r}
                          onChange={() => setRole(r)}
                          className="size-4 accent-accent"
                        />
                        {auth.register.roles[r].label}
                      </span>
                      <span className="text-[11.5px] leading-[1.8] text-faint">
                        {auth.register.roles[r].hint}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-name">{auth.register.name.label}</Label>
                <Input
                  id="r-name"
                  name="name"
                  autoComplete="name"
                  placeholder={auth.register.name.placeholder}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-email">{auth.register.email.label}</Label>
                <Input
                  id="r-email"
                  name="email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  placeholder={auth.register.email.placeholder}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="r-password">{auth.register.password.label}</Label>
                <PasswordInput
                  id="r-password"
                  name="password"
                  autoComplete="new-password"
                  minLength={8}
                  placeholder={auth.register.password.placeholder}
                  required
                />
              </div>
              <label className="flex items-start gap-2 text-[13px] leading-[1.9]">
                <input type="checkbox" required className="mt-1.5 size-4 shrink-0 accent-accent" />
                {auth.register.terms}
              </label>
              <button
                type="submit"
                disabled={busy}
                className="btn-solid h-12 justify-center text-[14.5px] disabled:opacity-60"
              >
                {busy ? auth.pending : auth.register.submit}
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
          <h1 className="mt-1 text-[32px] leading-[1.6] text-white max-sm:text-[26px]">
            {auth.aside.title}
          </h1>
          <p className="mt-3 leading-[2] text-white/78">{auth.aside.lead}</p>
          <ul className="mt-5 flex flex-col gap-3">
            {auth.aside.benefits.map((b) => (
              <li key={b} className="flex gap-3 leading-[1.9]">
                <span className="mt-2.5 size-2 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
          <p className="mt-8 font-calligraphy text-[24px] leading-[1.9] text-gold">
            {auth.aside.verse}
          </p>
          <p className="mt-8 text-[12px] text-white/55">{auth.aside.unit}</p>
        </div>
      </aside>
    </div>
  )
}
