import type { ChatSender, ChatStatus } from "./chat-rules"

/**
 * WebSocket contract for live chat (endpoint `/_ws/chat`). Pure and shared by
 * the server hub, the socket endpoint and the browser hook.
 *
 * Messages are still *sent* through the authenticated server functions
 * (saved to the database, rate-limited); the socket only *delivers* them the
 * moment they are saved, and tells visitors whether an admin is online.
 */

export const CHAT_SOCKET_PATH = "/_ws/chat"

/** Client heartbeat: keeps proxies (Cloudflare, LiteSpeed) from closing idle sockets. */
export const HEARTBEAT_MS = 25_000
/** Reconnect backoff: 1 s, 2 s, 4 s … capped at 30 s. */
export function reconnectDelay(attempt: number): number {
  return Math.min(30_000, 1000 * 2 ** Math.max(0, attempt))
}

export interface ChatLineEvent {
  id: number
  sender: ChatSender
  body: string
  createdAt: string
}

/** Pushed to a visitor's sockets. */
export type VisitorEvent =
  | { type: "message"; line: ChatLineEvent }
  | { type: "presence"; online: boolean }
  | { type: "status"; status: ChatStatus }

/** Pushed to admin sockets. */
export type AdminEvent =
  | { type: "message"; conversationId: string; line: ChatLineEvent }
  | { type: "conversation"; conversationId: string }

export type ChatSocketEvent = VisitorEvent | AdminEvent | { type: "pong" }

export function parseEvent(raw: string): ChatSocketEvent | null {
  try {
    const value = JSON.parse(raw) as { type?: unknown }
    return value && typeof value.type === "string" ? (value as ChatSocketEvent) : null
  } catch {
    return null
  }
}

/**
 * Cross-site WebSocket hijacking guard: browsers send cookies with a socket
 * opened from any site, so the Origin must be this site — the public APP_URL,
 * or the host the request was addressed to (tunnels, staging hosts).
 */
export function originAllowed(input: {
  origin: string | null
  appUrl: string
  host: string | null
  forwardedHost: string | null
  /**
   * Development only: Nitro's dev server proxies sockets to its worker and
   * drops the Host header, so local origins (localhost, 127.0.0.1) are allowed.
   */
  allowLocal?: boolean
}): boolean {
  if (!input.origin) return false
  let originHost: string
  let originHostname: string
  try {
    const url = new URL(input.origin)
    originHost = url.host
    originHostname = url.hostname
  } catch {
    return false
  }
  if (input.allowLocal && ["localhost", "127.0.0.1", "[::1]"].includes(originHostname)) {
    return true
  }
  const appHost = (() => {
    try {
      return new URL(input.appUrl).host
    } catch {
      return null
    }
  })()
  return [appHost, input.host, input.forwardedHost?.split(",")[0]?.trim()].some(
    (h) => !!h && h === originHost,
  )
}

/** Read one cookie from a raw Cookie header. */
export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=")
    if (key === name) {
      try {
        return decodeURIComponent(rest.join("="))
      } catch {
        return undefined
      }
    }
  }
  return undefined
}
