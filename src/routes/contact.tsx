import { createFileRoute } from "@tanstack/react-router"
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react"

import { PageHero } from "@/components/patterns/page-hero"
import { ContactForm } from "@/components/patterns/public-form"
import { contact } from "@/modules/content"

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: contact.documentTitle }] }),
  component: ContactPage,
})

const channelIcons = [Mail, Send, Phone]

function ContactPage() {
  const { form, office, channels } = contact
  return (
    <>
      <PageHero
        breadcrumb={[{ href: "/", label: "صفحه اصلی" }, { label: contact.breadcrumb }]}
        title={contact.title}
        watermark="مکاتبه"
      />

      <div className="container-site section-gap grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <ContactForm
          idPrefix="c"
          className="panel p-8 max-sm:p-5"
          fields={form.fields}
          submitLabel={form.submit}
          wideSubmit
          header={
            <>
              <span className="chip">{form.eyebrow}</span>
              <h2 className="text-section">{form.title}</h2>
              <p className="text-[13.5px] text-faint">{form.lead}</p>
            </>
          }
        />

        <div className="flex flex-col gap-6">
          <section className="panel p-6">
            <span className="chip">
              <MapPin className="size-3.5" aria-hidden="true" />
              {office.eyebrow}
            </span>
            <h3 className="text-[18px]">{office.title}</h3>
            <p className="mt-2 leading-[2] text-body">{office.address}</p>
            <p className="mt-3 flex items-start gap-2 text-[13.5px]">
              <Clock className="mt-1.5 size-4 shrink-0 text-accent-ink" aria-hidden="true" />
              <span>
                <b>{office.hoursLabel}</b> {office.hours}
              </span>
            </p>
          </section>

          <section className="panel p-6">
            <span className="chip">{channels.eyebrow}</span>
            <h3 className="text-[18px]">{channels.title}</h3>
            <ul className="mt-3 flex flex-col">
              {channels.items.map((c, i) => {
                const Icon = channelIcons[i] ?? Mail
                return (
                  <li key={c.label} className="media-row">
                    <span className="grid size-10 shrink-0 place-items-center rounded-bubble-s bg-accent-soft text-accent-ink">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12.5px] text-faint">{c.label}</span>
                      <span className="ltr block text-[14px] font-bold select-all">{c.value}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}
