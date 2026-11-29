import { useState } from "react"

import { authClient } from "@/modules/auth/auth-client"

/** Ends the session and returns to the homepage with a full reload. */
export function SignOutButton({
  className,
  label = "خروج",
}: Readonly<{ className?: string; label?: string }>) {
  const [busy, setBusy] = useState(false)
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        await authClient.signOut()
        window.location.assign("/")
      }}
    >
      {label}
    </button>
  )
}
