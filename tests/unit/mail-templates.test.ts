import { describe, expect, it } from "vitest"

import {
  accountApprovedEmail,
  accountCreatedEmail,
  accountRejectedEmail,
  newSignupAdminEmail,
  passwordResetEmail,
} from "@/modules/mail/templates"
import { parseMailEnv } from "@/server/env"

describe("email templates", () => {
  it("renders right-to-left HTML with a text fallback", () => {
    const mail = accountApprovedEmail({
      name: "علی احمدی",
      loginUrl: "https://maktabtawhid.org/auth",
    })
    expect(mail.html).toContain('dir="rtl"')
    expect(mail.html).toContain("https://maktabtawhid.org/auth")
    expect(mail.text).toContain("علی احمدی")
    expect(mail.subject).toContain("تأیید")
  })

  it("escapes user-provided text", () => {
    const mail = accountRejectedEmail({
      name: "<script>x</script>",
      reason: 'a "quoted" <b>reason</b>',
    })
    expect(mail.html).not.toContain("<script>")
    expect(mail.html).toContain("&lt;script&gt;")
    expect(mail.html).toContain("&quot;quoted&quot;")
  })

  it("omits the reason line when no reason is given", () => {
    expect(accountRejectedEmail({ name: "x", reason: "  " }).text).not.toContain("توضیح دبیرخانه")
  })

  it("includes reset and welcome links", () => {
    const url = "https://maktabtawhid.org/auth/reset?token=abc"
    expect(passwordResetEmail({ name: "x", resetUrl: url }).html).toContain(url)
    expect(accountCreatedEmail({ name: "x", roleLabel: "ناظر", resetUrl: url }).text).toContain(
      "ناظر",
    )
  })

  it("tells admins who signed up", () => {
    const mail = newSignupAdminEmail({
      applicantName: "مریم",
      applicantEmail: "m@example.org",
      roleLabel: "محقق",
      reviewUrl: "https://maktabtawhid.org/admin/approvals",
    })
    expect(mail.subject).toContain("مریم")
    expect(mail.text).toContain("m@example.org")
  })
})

describe("mail environment", () => {
  it("defaults to logging when no SMTP host is set", () => {
    const env = parseMailEnv({})
    expect(env.SMTP_HOST).toBeUndefined()
    expect(env.SMTP_PORT).toBe(465)
    expect(env.SMTP_SECURE).toBe(false)
  })

  it("parses Hostinger settings", () => {
    const env = parseMailEnv({
      SMTP_HOST: "smtp.hostinger.com",
      SMTP_PORT: "465",
      SMTP_SECURE: "true",
    })
    expect(env).toMatchObject({
      SMTP_HOST: "smtp.hostinger.com",
      SMTP_PORT: 465,
      SMTP_SECURE: true,
    })
  })
})
