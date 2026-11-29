import { useEffect, useState } from "react"

import { formatKabulTime, formatLunarHijri, formatSolarHijri } from "@/lib/format"
import { home } from "@/modules/content"

/**
 * Live Kabul clock + Afghan Solar Hijri + Lunar Hijri dates (old site hero strip).
 * Renders placeholders on the server and fills in after hydration.
 */
export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const tz = { timeZone: "Asia/Kabul" } as const
  const cells = [
    {
      label: home.clock.time,
      value: now ? formatKabulTime(now, true) : "--:--:--",
      testId: "live-time",
    },
    { label: home.clock.solar, value: now ? formatSolarHijri(now, tz) : "—" },
    { label: home.clock.lunar, value: now ? formatLunarHijri(now, tz) : "—" },
  ]

  return (
    <dl className="grid grid-cols-3 overflow-hidden rounded-bubble border border-line-soft bg-surface shadow-card max-sm:grid-cols-1">
      {cells.map((c) => (
        <div
          key={c.label}
          className="flex flex-col gap-0.5 px-5 py-4 not-last:border-e not-last:border-line-soft max-sm:not-last:border-e-0 max-sm:not-last:border-b"
        >
          <dt className="text-[12px] text-faint">{c.label}</dt>
          <dd
            className="text-[17px] font-bold tabular-nums"
            data-testid={c.testId}
            suppressHydrationWarning
          >
            {c.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
