import { createFileRoute } from "@tanstack/react-router"

import { PageHero } from "@/components/patterns/page-hero"
import { PrayerTimes } from "@/components/patterns/prayer-times"
import { mainNav, prayer } from "@/modules/content"

/**
 * The old /prayer page returned HTTP 500. This page shows the prayer-time
 * block the old homepage published, unchanged, under the nav label.
 */
export const Route = createFileRoute("/prayer")({
  head: () => ({ meta: [{ title: `${prayer.title} | مکتب توحید` }] }),
  component: PrayerPage,
})

function PrayerPage() {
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
        <PrayerTimes />
      </section>
    </>
  )
}
