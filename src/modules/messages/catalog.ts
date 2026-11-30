/**
 * Inbox enumerations (requirement §2: every email, comment or message sent
 * from the site appears in the dashboard with its full text). Pure and
 * dependency-free: the database schema imports this file by relative path.
 */

/** contact = the contact form (on /contact and the home page); comment = article comment. */
export const messageKinds = ["contact", "comment"] as const
export type MessageKind = (typeof messageKinds)[number]

/**
 * Contact messages: new → read → archived.
 * Comments: pending → approved | rejected (only approved ones are public).
 */
export const messageStatuses = [
  "new",
  "read",
  "archived",
  "pending",
  "approved",
  "rejected",
] as const
export type MessageStatus = (typeof messageStatuses)[number]

export const contactStatuses = [
  "new",
  "read",
  "archived",
] as const satisfies readonly MessageStatus[]
export const commentStatuses = [
  "pending",
  "approved",
  "rejected",
] as const satisfies readonly MessageStatus[]

export const messageStatusLabels: Record<MessageStatus, string> = {
  new: "تازه",
  read: "خوانده‌شده",
  archived: "بایگانی",
  pending: "در انتظار تأیید",
  approved: "تأییدشده",
  rejected: "ردشده",
}
