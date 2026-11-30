// Every table is exported from this barrel so the app, migrations and scripts
// share one contract.
import { auditLog } from "./audit"
import { account, session, user, verification } from "./auth"
import { chatConversation, chatMessage } from "./chat"
import { article, book, journalIssue, mediaFile, scholar } from "./content"
import { message, prayerTime, siteSetting } from "./site"

export { auditLog } from "./audit"
export { account, session, type UserRow, user, verification } from "./auth"
export {
  type ChatConversationRow,
  type ChatMessageRow,
  chatConversation,
  chatMessage,
} from "./chat"
export {
  type ArticleRow,
  article,
  type BookRow,
  book,
  type EducationEntry,
  type JournalIssueRow,
  journalIssue,
  type MediaFileRow,
  mediaFile,
  type ScholarRow,
  scholar,
} from "./content"
export {
  type MessageRow,
  message,
  type PrayerTimeRow,
  prayerTime,
  siteSetting,
} from "./site"

export const schema = {
  user,
  session,
  account,
  verification,
  auditLog,
  mediaFile,
  scholar,
  journalIssue,
  book,
  article,
  message,
  siteSetting,
  prayerTime,
  chatConversation,
  chatMessage,
}

export type DatabaseSchema = typeof schema
