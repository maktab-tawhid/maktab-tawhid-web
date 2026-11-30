import { createHash, timingSafeEqual } from "node:crypto"
import { eq } from "drizzle-orm"

import { getDatabase } from "@/db/client.server"
import { chatConversation } from "@/db/schema"
import { parseChatCookie } from "@/modules/chat/chat-rules"

/**
 * Visitor identity for live chat, usable both from server functions and from
 * the WebSocket endpoint (which runs outside TanStack's request context, so
 * this file takes the raw cookie value instead of reading it itself).
 */

export const hashSecret = (secret: string) => createHash("sha256").update(secret).digest("hex")

/** The conversation a `mt_chat` cookie value proves access to, or null. */
export async function conversationForCookie(raw: string | undefined) {
  const parsed = parseChatCookie(raw)
  if (!parsed) return null
  const [row] = await getDatabase()
    .select()
    .from(chatConversation)
    .where(eq(chatConversation.id, parsed.id))
    .limit(1)
  if (!row) return null
  const expected = Buffer.from(row.secretHash, "hex")
  const given = Buffer.from(hashSecret(parsed.secret), "hex")
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  return row
}
