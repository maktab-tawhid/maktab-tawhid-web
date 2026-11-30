import { createFileRoute } from "@tanstack/react-router"

import { PageHero } from "@/components/patterns/page-hero"
import { PrayerTimes } from "@/components/patterns/prayer-times"
import { toFaDigits } from "@/lib/format"
import { cn } from "@/lib/utils"
import { mainNav, prayer } from "@/modules/content"
import { prayerFields, prayerLabels, solarMonths } from "@/modules/settings/prayer-rules"
import { getPrayerMonth, getPrayerToday } from "@/modules/settings/settings.functions"

/**
 * Prayer times for Kabul: today's row and the current month's table, both
 * set from the dashboard (requirement §5). Without a table the page shows the
 * times the old site published.
 */
export const Route = createFileRoute("/prayer")({
  head: () => ({ meta: [{ title: `${prayer.title} | مکتب توحید` }] }),
  loader: async () => {
    const today = await getPrayerToday({ data: {} })
    const month = await getPrayerMonth({ data: { month: today.month } })
    return { today, month }
  },
  component: PrayerPage,
})

function PrayerPage() {
  const { today, month } = Route.useLoaderData()
  const label = mainNav.find((n) => n.href === "/prayer")?.label ?? ""
  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label }]}
        title={prayer.title}
        lead={prayer.lead}
        watermark="نماز"
      />
      <section className="container-site section-gap">
        <PrayerTimes today={today} />
      </section>

      {month.length ? (
        <section className="container-site section-gap" aria-labelledby="month-title">
          <h2 id="month-title" className="mb-4 text-[18px]">
            اوقات شرعی ماه {solarMonths[today.month - 1]}
          </h2>
          <div className="panel overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-[13.5px]">
              <thead className="bg-paper text-[12.5px] text-faint">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">روز</th>
                  {prayerFields.map((f) => (
                    <th key={f} className="px-3 py-3 text-center font-medium">
                      {prayerLabels[f]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {month.map((d) => {
                  const isToday = d.day === today.day
                  return (
                    <tr
                      key={d.day}
                      aria-current={isToday ? "date" : undefined}
                      className={cn(
                        "border-t border-line-soft",
                        isToday && "bg-accent-soft font-bold text-accent-ink",
                      )}
                    >
                      <th scope="row" className="px-4 py-2 text-start font-bold">
                        {toFaDigits(d.day)} {solarMonths[today.month - 1]}
                      </th>
                      {prayerFields.map((f) => (
                        <td key={f} className="px-3 py-2 text-center tabular-nums">
                          {toFaDigits(d[f])}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  )
}
