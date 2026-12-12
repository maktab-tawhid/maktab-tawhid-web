import { sql } from "drizzle-orm"
import {
  bigint,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core"

// Relative import: drizzle-kit and scripts load this file outside Vite's alias resolution.
import { chatSenders, chatStatuses } from "../../modules/chat/chat-rules"

/** Live chat (milestone 6): one conversation per visitor browser, polled by both sides. */

export const chatConversation = mysqlTable(
  "chat_conversation",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    /** SHA-256 of the secret kept in the visitor's cookie. */
    secretHash: varchar("secret_hash", { length: 64 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 191 }),
    userId: varchar("user_id", { length: 36 }),
    status: mysqlEnum("status", chatStatuses).notNull().default("open"),
    /** Visitor messages the admins have not opened yet. */
    unreadForAdmin: int("unread_for_admin", { unsigned: true }).notNull().default(0),
    lastMessageAt: timestamp("last_message_at", { fsp: 3 }).default(sql`CURRENT_TIMESTAMP(3)`).notNull(),
    lastAdminReplyAt: timestamp("last_admin_reply_at", { fsp: 3 }),
    /** When the "new chat while offline" email went out (once per conversation). */
    notifiedAt: timestamp("notified_at", { fsp: 3 }),
    ipHash: varchar("ip_hash", { length: 64 }),
    createdAt: timestamp("created_at", { fsp: 3 }).default(sql`CURRENT_TIMESTAMP(3)`).notNull(),
  },
  (t) => [
    index("chat_conv_activity_idx").on(t.lastMessageAt),
    index("chat_conv_ip_idx").on(t.ipHash, t.createdAt),
  ],
)

export const chatMessage = mysqlTable(
  "chat_message",
  {
    id: bigint("id", { mode: "number", unsigned: true }).autoincrement().primaryKey(),
    conversationId: varchar("conversation_id", { length: 36 }).notNull(),
    sender: mysqlEnum("sender", chatSenders).notNull(),
    /** Admin who replied (null for visitor messages). */
    adminId: varchar("admin_id", { length: 36 }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { fsp: 3 }).default(sql`CURRENT_TIMESTAMP(3)`).notNull(),
  },
  (t) => [index("chat_msg_conv_idx").on(t.conversationId, t.id)],
)

export type ChatConversationRow = typeof chatConversation.$inferSelect
export type ChatMessageRow = typeof chatMessage.$inferSelect
