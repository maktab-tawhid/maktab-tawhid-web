import { createFileRoute } from "@tanstack/react-router"
import { type FormEvent, useState } from "react"

import { AuthAlert, AuthCard } from "@/components/site/auth-card"
import { Input, Label } from "@/components/ui/input"
import { authClient } from "@/modules/auth/auth-client"
import { auth } from "@/modules/content"

/** /auth/forgot — request a password-reset email. */
export const Route = createFileRoute("/auth_/forgot")({
  head: () => ({ meta: [{ title: auth.forgot.documentTitle }] }),
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim()
    setBusy(true)
    setError(null)
    const { error: err } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/auth/reset",
    })
    setBusy(false)
    // Same answer whether or not the email exists, so accounts can't be probed.
    if (err && err.status !== 404) {
      setError(auth.errors.generic)
      return
    }
    setSent(true)
  }

  return (
    <AuthCard title={auth.forgot.title} lead={sent ? undefined : auth.forgot.lead}>
      {sent ? (
        <AuthAlert tone="ok">{auth.forgot.sent}</AuthAlert>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="f-email">{auth.login.email.label}</Label>
            <Input
              id="f-email"
              name="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder={auth.login.email.placeholder}
              required
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="btn-solid h-12 justify-center text-[14.5px] disabled:opacity-60"
          >
            {busy ? auth.pending : auth.forgot.submit}
          </button>
        </form>
      )}
      <a href="/auth" className="text-center text-[13px] font-bold text-accent-ink hover:underline">
        {auth.forgot.backToLogin}
      </a>
    </AuthCard>
  )
}
