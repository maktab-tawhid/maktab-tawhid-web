import { defineWebSocketHandler } from "nitro"

import { can } from "@/modules/access"
import { toSessionUser } from "@/modules/auth/auth-rules"
import { CHAT_COOKIE } from "@/modules/chat/chat-rules"
import { originAllowed, readCookie } from "@/modules/chat/chat-socket-rules"
import { getAuth } from "@/server/auth/auth.server"
import {
  addAdmin,
  addVisitor,
  removeAdmin,
  removeVisitor,
  type SocketPeer,
} from "@/server/chat-hub.server"
import { conversationForCookie } from "@/server/chat-identity.server"

/**
 * GET /_ws/chat — live chat delivery (registered in vite.config.ts with
 * Nitro's `features.websocket`).
 *
 * - `?as=admin` (optionally `&page=chat`): needs a signed-in admin with
 *   `chat:reply`. Only sockets from /admin/chat count as "admin online".
 * - otherwise a visitor: the `mt_chat` cookie picks the conversation; without
 *   one the socket only receives online/offline presence.
 *
 * The socket is receive-only apart from a "ping" heartbeat: messages are sent
 * through the chat server functions, which publish here after saving.
 */

type Context =
  | { role: "admin"; userId: string; onChatPage: boolean; checkedAt: number }
  | { role: "visitor"; conversationId: string }

/** Open admin sockets re-check their session this often (via the heartbeat). */
const RECHECK_MS = 5 * 60_000

async function chatAdmin(headers: Headers) {
  const result = await getAuth().api.getSession({ headers })
  const actor = toSessionUser(result?.user as Record<string, unknown> | undefined)
  return can(actor, "chat:reply") ? actor : null
}

const forbidden = (status: number) => new Response(null, { status })

export default defineWebSocketHandler({
  async upgrade(request) {
    const headers = request.headers
    if (
      !originAllowed({
        origin: headers.get("origin"),
        appUrl: process.env.APP_URL ?? "",
        host: headers.get("host"),
        forwardedHost: headers.get("x-forwarded-host"),
        allowLocal: process.env.NODE_ENV !== "production",
      })
    ) {
      console.warn(`[chat-socket] refused origin ${headers.get("origin") ?? "(none)"}`)
      return forbidden(403)
    }

    const url = new URL(request.url, "http://localhost")
    if (url.searchParams.get("as") === "admin") {
      const actor = await chatAdmin(headers)
      if (!actor) return forbidden(401)
      return {
        context: {
          role: "admin",
          userId: actor.id,
          onChatPage: url.searchParams.get("page") === "chat",
          checkedAt: Date.now(),
        } satisfies Context,
      }
    }

    const conv = await conversationForCookie(readCookie(headers.get("cookie"), CHAT_COOKIE))
    return { context: { role: "visitor", conversationId: conv?.id ?? "" } satisfies Context }
  },

  open(peer) {
    const ctx = peer.context as Context
    if (ctx.role === "admin") addAdmin(peer as SocketPeer, ctx.userId, ctx.onChatPage)
    else addVisitor(ctx.conversationId, peer as SocketPeer)
  },

  async message(peer, message) {
    // Only the heartbeat is accepted from clients.
    if (message.text() !== "ping") return
    peer.send(JSON.stringify({ type: "pong" }))
    // A long-open admin socket must not outlive a revoked session or role.
    const ctx = peer.context as Context
    if (ctx.role === "admin" && Date.now() - ctx.checkedAt > RECHECK_MS) {
      ctx.checkedAt = Date.now()
      if (!(await chatAdmin(peer.request.headers))) {
        removeAdmin(peer as SocketPeer)
        peer.close(4401, "session ended")
      }
    }
  },

  close(peer) {
    const ctx = peer.context as Context
    if (ctx.role === "admin") removeAdmin(peer as SocketPeer)
    else removeVisitor(ctx.conversationId, peer as SocketPeer)
  },
})
