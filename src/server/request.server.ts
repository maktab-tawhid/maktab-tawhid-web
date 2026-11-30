import "@tanstack/react-start/server-only"

import { createHmac } from "node:crypto"
import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server"

import { RATE_LIMIT } from "@/modules/messages/message-rules"
import { getAuthEnv } from "@/server/env.server"

/**
 * The client address as seen by our proxies. Each proxy appends the address
 * it received from to X-Forwarded-For, so with N trusted proxies in front of
 * the app the client is the Nth entry from the right; entries further left
 * come from the visitor and can be forged. TRUSTED_PROXY_HOPS defaults to 1
 * (Hostinger's web server); set 2 if Hostinger CDN is also enabled.
 */
function clientIp(): string {
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_HOPS) || 1)
  const entries = (getRequestHeader("x-forwarded-for") ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean)
  return entries.at(-hops) ?? entries[0] ?? getRequestIP() ?? "unknown"
}

/**
 * Keyed hash of the client IP: enough to rate-limit public forms without
 * storing anyone's address. Requests without a known address share one bucket.
 */
export function clientIpHash(): string {
  return createHmac("sha256", getAuthEnv().AUTH_SECRET).update(`ip:${clientIp()}`).digest("hex")
}

/**
 * Submissions allowed per IP per window for the contact form and comments.
 * FORM_RATE_LIMIT overrides the default (e.g. a higher value if many visitors
 * share one mobile carrier IP); 0 turns all public-form and chat limits off.
 * Without FORM_RATE_LIMIT, limits apply in production only: in development
 * one person sends every test message from one address and would hit them at once.
 */
export function formRateLimit(): number {
  const raw = process.env.FORM_RATE_LIMIT
  if (raw === undefined || raw === "") {
    return process.env.NODE_ENV === "production" ? RATE_LIMIT.maxPerWindow : 0
  }
  const n = Number(raw)
  return Number.isInteger(n) && n >= 0 ? n : RATE_LIMIT.maxPerWindow
}

/** True when public-form and chat limits are off (see formRateLimit). */
export function limitsDisabled(): boolean {
  return formRateLimit() === 0
}
