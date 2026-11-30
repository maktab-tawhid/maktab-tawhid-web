import "@tanstack/react-start/server-only"

import { getDatabase } from "@/db/client.server"
import { auditLog } from "@/db/schema"
import { formatSolarHijri } from "@/lib/format"

/** One row in audit_log for every dashboard change. */
export async function audit(
  actorId: string,
  action: string,
  target: { type: string; id: string | number },
  details?: Record<string, unknown>,
): Promise<void> {
  await getDatabase()
    .insert(auditLog)
    .values({ actorId, action, targetType: target.type, targetId: String(target.id), details })
}

/** Solar month and year for "date" labels when the form leaves them empty, e.g. "قوس ۱۴۰۵". */
export function currentDateLabel(now = new Date()): string {
  return formatSolarHijri(now, { day: undefined })
}
