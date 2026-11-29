// Every table is exported from this barrel so the app, migrations and scripts
// share one contract. Content tables arrive with milestone 3.
import { auditLog } from "./audit"
import { account, session, user, verification } from "./auth"

export { auditLog } from "./audit"
export { account, session, type UserRow, user, verification } from "./auth"

export const schema = { user, session, account, verification, auditLog }

export type DatabaseSchema = typeof schema
