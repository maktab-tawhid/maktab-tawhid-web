import { CheckCircle2 } from "lucide-react"
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react"

import { Input, Label, Textarea } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { type SubmitResult, submitErrorMessages } from "@/modules/messages/message-rules"
import { submitContact } from "@/modules/messages/messages.functions"

/**
 * Shared behaviour of the public forms (contact, comments): the hidden
 * honeypot, the fill-time stamp, sending state and the result message.
 */
export function usePublicForm(
  send: (
    fields: Record<string, string>,
    antiSpam: { website: string; elapsedMs: number },
  ) => Promise<SubmitResult>,
) {
  const shownAt = useRef(0)
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle")
  const [error, setError] = useState<string | null>(null)
  // Submitting before hydration would do a native form submit (data in the
  // URL / lost message), so the button stays disabled until the app is live.
  const [ready, setReady] = useState(false)

  useEffect(() => {
    shownAt.current = Date.now()
    setReady(true)
  }, [])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(
      [...new FormData(form).entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]),
    )
    const { website = "", ...fields } = data
    setState("sending")
    setError(null)
    try {
      const result = await send(fields, { website, elapsedMs: Date.now() - shownAt.current })
      if (result.ok) {
        setState("sent")
        form.reset()
      } else {
        setState("idle")
        setError(submitErrorMessages[result.code])
      }
    } catch {
      setState("idle")
      setError(submitErrorMessages.INVALID)
    }
  }

  return { state, error, ready, onSubmit, reset: () => setState("idle") }
}

/** Invisible to people (off-screen, not focusable); bots tend to fill it. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -start-[9999px] top-auto h-px w-px overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  )
}

export function FormSent({
  children,
  onAgain,
}: Readonly<{ children: ReactNode; onAgain: () => void }>) {
  return (
    <div
      role="status"
      className="flex flex-col items-start gap-3 rounded-s border border-ok/30 bg-ok-soft p-5 text-ok"
    >
      <p className="flex items-center gap-2 font-bold">
        <CheckCircle2 className="size-5" aria-hidden="true" />
        {children}
      </p>
      <button type="button" className="btn-more cursor-pointer" onClick={onAgain}>
        ارسال پیام دیگر
      </button>
    </div>
  )
}

type Field = { label: string; placeholder: string }

/** Contact form used on /contact and on the home page; messages land in the dashboard inbox. */
export function ContactForm({
  idPrefix,
  fields,
  submitLabel,
  header,
  className,
  wideSubmit = false,
}: Readonly<{
  idPrefix: string
  fields: { name: Field; email: Field; subject: Field; message: Field }
  submitLabel: string
  header?: ReactNode
  className?: string
  wideSubmit?: boolean
}>) {
  const { state, error, ready, onSubmit, reset } = usePublicForm((f, antiSpam) =>
    submitContact({
      data: {
        name: f.name ?? "",
        email: f.email ?? "",
        subject: f.subject ?? "",
        message: f.message ?? "",
        ...antiSpam,
      },
    }),
  )
  const id = (name: string) => `${idPrefix}-${name}`

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      className={cn("relative grid gap-4 sm:grid-cols-2", className)}
    >
      {header ? <div className="sm:col-span-2">{header}</div> : null}
      {state === "sent" ? (
        <div className="sm:col-span-2">
          <FormSent onAgain={reset}>
            پیام شما دریافت شد. دبیرخانه به‌زودی با شما مکاتبه می‌کند.
          </FormSent>
        </div>
      ) : (
        <>
          <Honeypot />
          {error ? (
            <p
              role="alert"
              className="rounded-s bg-danger-soft px-4 py-3 text-[13px] text-danger sm:col-span-2"
            >
              {error}
            </p>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={id("name")}>{fields.name.label}</Label>
            <Input
              id={id("name")}
              name="name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              placeholder={fields.name.placeholder}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={id("email")}>{fields.email.label}</Label>
            <Input
              id={id("email")}
              name="email"
              type="email"
              dir="ltr"
              required
              maxLength={191}
              autoComplete="email"
              placeholder={fields.email.placeholder}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor={id("subject")}>{fields.subject.label}</Label>
            <Input
              id={id("subject")}
              name="subject"
              required
              minLength={2}
              maxLength={200}
              placeholder={fields.subject.placeholder}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor={id("message")}>{fields.message.label}</Label>
            <Textarea
              id={id("message")}
              name="message"
              required
              minLength={10}
              maxLength={5000}
              placeholder={fields.message.placeholder}
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={!ready || state === "sending"}
              className={cn(
                "btn-solid h-12 text-[14.5px]",
                wideSubmit ? "w-full justify-center" : "px-8",
              )}
            >
              {state === "sending" ? "در حال ارسال…" : submitLabel}
            </button>
          </div>
        </>
      )}
    </form>
  )
}
