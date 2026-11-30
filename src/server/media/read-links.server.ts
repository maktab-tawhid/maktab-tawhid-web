import "@tanstack/react-start/server-only"

import { readLinkFor, verifyReadLink } from "@/modules/media/signed-links"
import { getAuthEnv } from "@/server/env.server"

/** Signed reader link for a journal PDF, keyed with AUTH_SECRET. */
export function journalReadLink(fileId: string): string {
  return readLinkFor(fileId, getAuthEnv().AUTH_SECRET)
}

export function checkReadLink(input: { fileId: string; exp: string | null; sig: string | null }) {
  return verifyReadLink(input, getAuthEnv().AUTH_SECRET)
}
