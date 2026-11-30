import type { AdminEvent, VisitorEvent } from "@/modules/chat/chat-socket-rules"

/**
 * In-process registry of open chat sockets. The socket endpoint registers
 * peers; the chat server functions publish to them right after saving a
 * message. Kept on globalThis so the endpoint bundle and the server-function
 * bundle share one hub inside the Node process.
 *
 * One process only: if the app ever runs several Node processes behind a
 * load balancer, publishing needs a shared channel (e.g. Redis pub/sub,
 * which crossws supports) — see docs/architecture.md.
 */

export interface SocketPeer {
  readonly id: string
  send(data: string): unknown
}

interface AdminEntry {
  peer: SocketPeer & { close?: (code?: number, reason?: string) => void }
  userId: string
  onChatPage: boolean
}

interface Hub {
  /** Visitor sockets by conversation id ("" = visitor who has not started a chat yet). */
  visitors: Map<string, Set<SocketPeer>>
  /** Admin sockets; `onChatPage` decides presence. */
  admins: Map<string, AdminEntry>
  /** Last time /admin/chat polled (hosts without WebSockets fall back to polling). */
  lastAdminPoll: number
}

const KEY = "__maktabChatHub"
const g = globalThis as typeof globalThis & { [KEY]?: Hub }

function hub(): Hub {
  g[KEY] ??= { visitors: new Map(), admins: new Map(), lastAdminPoll: 0 }
  return g[KEY]
}

function sendSafe(peer: SocketPeer, event: unknown) {
  try {
    peer.send(JSON.stringify(event))
  } catch {
    // A dying socket; its close handler removes it.
  }
}

/** Without sockets, a visible /admin/chat polling within this window counts as online. */
const POLL_PRESENCE_MS = 60_000

/**
 * An admin is online when at least one admin has /admin/chat open on a live
 * socket — or, where WebSockets are unavailable, that page polled recently.
 */
export function adminsOnlineNow(): boolean {
  for (const a of hub().admins.values()) if (a.onChatPage) return true
  return Date.now() - hub().lastAdminPoll < POLL_PRESENCE_MS
}

/** Called by the chat list poll (the socket fallback) from a visible tab. */
export function markAdminPolled() {
  hub().lastAdminPoll = Date.now()
}

function broadcastPresence() {
  const online = adminsOnlineNow()
  for (const set of hub().visitors.values()) {
    for (const peer of set) sendSafe(peer, { type: "presence", online } satisfies VisitorEvent)
  }
}

export function addVisitor(conversationId: string, peer: SocketPeer) {
  const { visitors } = hub()
  const set = visitors.get(conversationId) ?? new Set()
  set.add(peer)
  visitors.set(conversationId, set)
  sendSafe(peer, { type: "presence", online: adminsOnlineNow() } satisfies VisitorEvent)
}

export function removeVisitor(conversationId: string, peer: SocketPeer) {
  const { visitors } = hub()
  const set = visitors.get(conversationId)
  if (!set) return
  set.delete(peer)
  if (!set.size) visitors.delete(conversationId)
}

export function addAdmin(peer: AdminEntry["peer"], userId: string, onChatPage: boolean) {
  const wasOnline = adminsOnlineNow()
  hub().admins.set(peer.id, { peer, userId, onChatPage })
  if (adminsOnlineNow() !== wasOnline) broadcastPresence()
}

export function removeAdmin(peer: SocketPeer) {
  const wasOnline = adminsOnlineNow()
  hub().admins.delete(peer.id)
  if (adminsOnlineNow() !== wasOnline) broadcastPresence()
}

/** Deliver an event to every socket of one visitor conversation. */
export function publishToVisitor(conversationId: string, event: VisitorEvent) {
  for (const peer of hub().visitors.get(conversationId) ?? []) sendSafe(peer, event)
}

/** Deliver an event to every admin socket (chat page and sidebar badges). */
export function publishToAdmins(event: AdminEvent) {
  for (const { peer } of hub().admins.values()) sendSafe(peer, event)
}

/** Close every admin socket of a user (account disabled, role changed). */
export function closeAdminSockets(userId: string) {
  for (const entry of [...hub().admins.values()]) {
    if (entry.userId !== userId) continue
    try {
      entry.peer.close?.(4401, "access revoked")
    } catch {
      // Already gone.
    }
    removeAdmin(entry.peer)
  }
}

/** For diagnostics and tests. */
export function hubStats() {
  const { visitors, admins } = hub()
  let visitorSockets = 0
  for (const set of visitors.values()) visitorSockets += set.size
  return { visitorSockets, adminSockets: admins.size, adminsOnline: adminsOnlineNow() }
}
