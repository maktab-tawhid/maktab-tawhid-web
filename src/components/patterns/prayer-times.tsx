import { cn } from "@/lib/utils"
import { prayer } from "@/modules/content"

/** Five prayer-time cells for Kabul (data as published on the old site). */
export function PrayerTimes({ inverse = false }: Readonly<{ inverse?: boolean }>) {
  return (
    <ul className="grid grid-cols-5 gap-3 max-md:grid-cols-3 max-sm:grid-cols-2">
      {prayer.times.map((p) => (
        <li
          key={p.label}
          className={cn(
            "flex flex-col items-center gap-0.5 rounded-bubble-s px-3 py-4 text-center",
            inverse
              ? "border border-white/12 bg-white/6 text-white"
              : "border border-line-soft bg-surface shadow-card",
          )}
        >
          {"note" in p ? (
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
  )
}
