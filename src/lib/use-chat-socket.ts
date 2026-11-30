import { useEffect, useRef, useState } from "react"

import {
  CHAT_SOCKET_PATH,
  type ChatSocketEvent,
  HEARTBEAT_MS,
  parseEvent,
  reconnectDelay,
} from "@/modules/chat/chat-socket-rules"

/**
 * Live-chat WebSocket with automatic reconnect (1 s → 30 s backoff) and a
 * heartbeat. `onOpen` runs on every (re)connect so the caller can fetch what
 * it missed while disconnected; `connected` lets callers fall back to slow
 * polling when sockets are unavailable (e.g. a host without WebSockets).
 *
 * `key` reconnects when it changes (e.g. after a visitor starts a chat and
 * receives the cookie that ties the socket to the conversation).
 */
export function useChatSocket({
  enabled,
  query = "",
  key = "",
  onEvent,
  onOpen,
}: {
  enabled: boolean
  query?: string
  key?: string
  onEvent: (event: ChatSocketEvent) => void
  onOpen?: () => void
}) {
  const [connected, setConnected] = useState(false)
  const handlers = useRef({ onEvent, onOpen })
  handlers.current = { onEvent, onOpen }

  // `key` is deliberately a dependency it never reads: changing it must
  // reconnect (e.g. after a visitor starts a chat, so the server ties the
  // socket to the new chat cookie).
  // biome-ignore lint/correctness/useExhaustiveDependencies: reconnect when key changes
  useEffect(() => {
    if (!enabled || typeof WebSocket === "undefined") return
    let socket: WebSocket | null = null
    let heartbeat: number | undefined
    let retry: number | undefined
    let attempt = 0
    let stopped = false

    const connect = () => {
      const scheme = window.location.protocol === "https:" ? "wss" : "ws"
      const url = `${scheme}://${window.location.host}${CHAT_SOCKET_PATH}${query ? `?${query}` : ""}`
      socket = new WebSocket(url)
      socket.onopen = () => {
        attempt = 0
        setConnected(true)
        handlers.current.onOpen?.()
        heartbeat = window.setInterval(() => socket?.send("ping"), HEARTBEAT_MS)
      }
      socket.onmessage = (e) => {
        const event = typeof e.data === "string" ? parseEvent(e.data) : null
        if (event && event.type !== "pong") handlers.current.onEvent(event)
      }
      socket.onclose = () => {
        setConnected(false)
        window.clearInterval(heartbeat)
        if (stopped) return
        retry = window.setTimeout(connect, reconnectDelay(attempt++))
      }
      socket.onerror = () => socket?.close()
    }

    connect()
    return () => {
      stopped = true
      window.clearInterval(heartbeat)
      window.clearTimeout(retry)
      if (socket) {
        // Detach first: the old socket's late "close" must not mark a newer
        // connection (StrictMode remount, key change) as disconnected.
        socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null
        socket.close()
      }
      setConnected(false)
    }
  }, [enabled, query, key])

  return { connected }
}
