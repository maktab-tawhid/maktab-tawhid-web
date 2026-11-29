import "@tanstack/react-start/server-only"

import nodemailer, { type Transporter } from "nodemailer"

import type { EmailMessage } from "@/modules/mail/templates"
import { getMailEnv } from "@/server/env.server"

let transporter: Transporter | null | undefined

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter
  const env = getMailEnv()
  transporter = env.SMTP_HOST
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
        // Hostinger stops requests after 120 s; never let a slow SMTP hang a request.
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      })
    : null
  return transporter
}

/**
 * Sends one email. Never throws: a mail failure is logged and reported as
 * `false` so that, for example, an approval still succeeds when SMTP is down.
 * Without SMTP_HOST (local dev, CI) the message is written to the log.
 */
export async function sendEmail(to: string, message: EmailMessage): Promise<boolean> {
  const env = getMailEnv()
  const transport = getTransporter()
  if (!transport) {
    console.info(`[mail:log] to=${to} subject="${message.subject}"\n${message.text}`)
    return true
  }
  try {
    await transport.sendMail({
      from: env.MAIL_FROM,
      to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    })
    return true
  } catch (error) {
    console.error(`[mail] failed to send "${message.subject}" to ${to}`, error)
    return false
  }
}

/** Absolute URL on this site for links in emails. */
export function appUrl(path: string): string {
  return new URL(path, getMailEnv().APP_URL).toString()
}
