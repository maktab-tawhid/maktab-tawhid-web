import { createFileRoute } from "@tanstack/react-router"
import { type FormEvent, useState } from "react"
import { z } from "zod"

import { AuthAlert, AuthCard } from "@/components/site/auth-card"
import { Label, PasswordInput } from "@/components/ui/input"
import { authClient } from "@/modules/auth/auth-client"
import { auth } from "@/modules/content"

const searchSchema = z.object({
  token: z.string().optional(),
  welcome: z.coerce.string().optional(),
})

/** /auth/reset?token=… — set a new password from the emailed link. */
export const Route = createFileRoute("/auth_/reset")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({ meta: [{ title: auth.reset.documentTitle }] }),
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const { token, welcome } = Route.useSearch()
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(token ? null : auth.reset.invalid)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!token) return
    const form = new FormData(e.currentTarget)
    const newPassword = String(form.get("password") ?? "")
    if (newPassword !== String(form.get("confirm") ?? "")) {
      setError(auth.reset.mismatch)
      return
    }
    setBusy(true)
    setError(null)
    const { error: err } = await authClient.resetPassword({ newPassword, token })
    setBusy(false)
    if (err) {
      const key = (err.code ?? "") as keyof typeof auth.errors
      setError(auth.errors[key] ?? auth.reset.invalid)
      return
    }
    setDone(true)
  }

  return (
    <AuthCard title={welcome ? auth.reset.welcomeTitle : auth.reset.title}>
      {done ? (
        <>
          <AuthAlert tone="ok">{auth.reset.done}</AuthAlert>
          <a href="/auth" className="btn-solid h-12 justify-center text-[14.5px]">
            {auth.reset.login}
          </a>
        </>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="r-password">{auth.reset.password.label}</Label>
            <PasswordInput
              id="r-password"
              name="password"
              autoComplete="new-password"
              minLength={8}
              placeholder={auth.reset.password.placeholder}
              required
              disabled={!token}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="r-confirm">{auth.reset.confirm.label}</Label>
            <PasswordInput
              id="r-confirm"
              name="confirm"
              autoComplete="new-password"
              minLength={8}
              placeholder={auth.reset.confirm.placeholder}
              required
              disabled={!token}
            />
          </div>
          <button
            type="submit"
            disabled={busy || !token}
            className="btn-solid h-12 justify-center text-[14.5px] disabled:opacity-60"
          >
            {busy ? auth.pending : auth.reset.submit}
          </button>
          {!token ? (
            <a
              href="/auth/forgot"
              className="text-center text-[13px] font-bold text-accent-ink hover:underline"
            >
              {auth.forgot.title}
            </a>
          ) : null}
        </form>
      )}
    </AuthCard>
  )
}
