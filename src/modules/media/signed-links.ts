import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Short-lived signed links for reading a PDF without an account (requirement
 * §4: visitors may read the journal but not download it). Server-only: never
 * import this from browser code (it is deliberately not re-exported from
 * "@/modules/media").
 *
 * A link is /api/files/<id>?read=1&exp=<unix seconds>&sig=<hmac>. The HMAC
 * covers the file id, the purpose and the expiry, keyed with AUTH_SECRET, so a
 * link cannot be moved to another file, extended, or forged.
 */

export const READ_LINK_TTL_SECONDS = 2 * 60 * 60

function signature(fileId: string, exp: number, secret: string): string {
  return createHmac("sha256", secret).update(`read:${fileId}:${exp}`).digest("base64url")
}

export function readLinkFor(
  fileId: string,
  secret: string,
  now = Date.now(),
  ttlSeconds = READ_LINK_TTL_SECONDS,
): string {
  const exp = Math.floor(now / 1000) + ttlSeconds
  return `/api/files/${fileId}?read=1&exp=${exp}&sig=${signature(fileId, exp, secret)}`
}

export type LinkCheck = "ok" | "expired" | "invalid"

export function verifyReadLink(
  input: { fileId: string; exp: string | null; sig: string | null },
  secret: string,
  now = Date.now(),
): LinkCheck {
  if (!input.exp || !input.sig || !/^\d{1,12}$/.test(input.exp)) return "invalid"
  const exp = Number(input.exp)
  const expected = Buffer.from(signature(input.fileId, exp, secret))
  const given = Buffer.from(input.sig)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return "invalid"
  return exp * 1000 < now ? "expired" : "ok"
}
