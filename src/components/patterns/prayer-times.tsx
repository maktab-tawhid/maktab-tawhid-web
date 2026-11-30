import { toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"
import { prayer } from "@/modules/content"
import { prayerFields, prayerLabels } from "@/modules/settings/prayer-rules"
import type { PrayerToday } from "@/modules/settings/settings.functions"

/**
 * Five prayer-time cells for Kabul. Shows today's row from the dashboard
 * table (requirement §5); without one, the times the old site published.
 */
export function PrayerTimes({
  inverse = false,
  today,
}: Readonly<{ inverse?: boolean; today?: PrayerToday | null }>) {
  const cells = today?.times
    ? prayerFields.map((f) => ({
        label: prayerLabels[f],
        time: toFaDigits(today.times?.[f] ?? ""),
        note: f === "dhuhr" ? "نیمروز" : undefined,
      }))
    : prayer.times.map((p) => ({
        label: p.label,
        time: p.time,
        note: "note" in p ? p.note : undefined,
      }))

  return (
    <div>
      {today?.times ? (
        <p className={cn("mb-3 text-[12.5px]", inverse ? "text-white/70" : "text-faint")}>
          اوقات امروز، {toFaDigits(today.dateLabel)}
        </p>
      ) : null}
      <ul className="grid grid-cols-5 gap-3 max-md:grid-cols-3 max-sm:grid-cols-2">
        {cells.map((p) => (
          <li
            key={p.label}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-bubble-s px-3 py-4 text-center",
              inverse
                ? "border border-white/12 bg-white/6 text-white"
                : "border border-line-soft bg-surface shadow-card",
            )}
          >
            {p.note ? (
              <span className={cn("text-[11px]", inverse ? "text-gold" : "text-accent-ink")}>
                {p.note}
              </span>
            ) : null}
            <span className={cn("text-[12.5px]", inverse ? "text-white/70" : "text-faint")}>
              {p.label}
            </span>
            <span className="text-[22px] font-bold tabular-nums">{p.time}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
