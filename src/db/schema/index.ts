// Every table is exported from this barrel so the app, migrations and scripts
// share one contract.
import { auditLog } from "./audit"
import { account, session, user, verification } from "./auth"
import { article, book, journalIssue, mediaFile, scholar } from "./content"

export { auditLog } from "./audit"
export { account, session, type UserRow, user, verification } from "./auth"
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
}

export type DatabaseSchema = typeof schema
