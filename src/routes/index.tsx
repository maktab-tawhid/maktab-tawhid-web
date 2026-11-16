import { createFileRoute } from "@tanstack/react-router"
import { ArrowUpLeft, BookOpen, Database, ShieldCheck, Sparkles } from "lucide-react"
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createFoundationInfo } from "@/modules/foundation/foundation"

export const Route = createFileRoute("/")({
  loader: () => createFoundationInfo(),
  component: HomePage,
})

const foundationItems = [
  {
    icon: BookOpen,
    title: "نشر فارسی و دری",
    description: "ساختار راست‌به‌چپ، قلم‌های محلی و تجربه‌ای خوانا برای محتوای علمی و دینی.",
  },
  {
    icon: Database,
    title: "زیرساخت داده",
    description: "PostgreSQL و Drizzle با مهاجرت‌های نسخه‌بندی‌شده و مرزهای روشن سمت سرور.",
  },
  {
    icon: ShieldCheck,
    title: "دسترسی قابل توسعه",
    description: "قرارداد نقش و مجوز مستقل از ارائه‌دهندهٔ ورود، آماده برای سامانهٔ مدیریت محتوا.",
  },
]

function HomePage() {
  const foundation = Route.useLoaderData()

  return (
    <main className="relative min-h-svh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_5%,oklch(0.86_0.06_82/.45),transparent_28%),radial-gradient(circle_at_90%_20%,oklch(0.72_0.07_162/.16),transparent_30%)]" />

      <section className="relative mx-auto flex w-full max-w-6xl flex-col px-5 pb-16 pt-8 sm:px-8 lg:px-12 lg:pb-24">
        <header className="flex items-center justify-between border-b border-border/70 pb-5">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <BookOpen className="size-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-lg font-bold text-foreground">مکتب توحید</p>
              <p className="text-xs text-muted-foreground">دانش، پژوهش و هدایت</p>
            </div>
          </div>
          <Badge variant="outline">زیربنای پروژه</Badge>
        </header>

        <div className="grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_.85fr] lg:py-24">
          <div className="max-w-3xl">
            <Badge className="mb-5 gap-2 bg-accent text-accent-foreground hover:bg-accent">
              <Sparkles className="size-3.5" aria-hidden="true" />
              آماده برای ساخت سامانهٔ نشر
            </Badge>
            <h1 className="max-w-3xl text-balance text-4xl font-bold leading-[1.35] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              زیربنایی آرام و استوار برای محتوای مکتب توحید
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-lg leading-9 text-muted-foreground sm:text-xl">
              این پروژه با معماری ماژولار، تایپ‌اسکریپت سخت‌گیرانه، پایگاه دادهٔ PostgreSQL و ابزارهای
              آزمون آماده شده است تا بخش عمومی و داشبورد نشر روی یک پایهٔ قابل اعتماد رشد کنند.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="/api/health" className={buttonVariants({ size: "lg" })}>
                بررسی سلامت سامانه
                <ArrowUpLeft className="size-4" aria-hidden="true" />
              </a>
              <HydrationDetails />
            </div>
          </div>

          <Card className="relative overflow-hidden border-primary/15 bg-card/85 shadow-xl shadow-primary/5 backdrop-blur">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-primary via-emerald-600 to-amber-500" />
            <CardHeader className="space-y-5 pb-4">
              <p
                className="font-calligraphy text-4xl leading-relaxed text-primary sm:text-5xl"
                data-testid="reyhan-sample"
              >
                بسم الله الرحمن الرحیم
              </p>
              <div>
                <CardTitle className="font-display text-3xl" data-testid="leila-sample">
                  آغاز یک مسیر روشن
                </CardTitle>
                <CardDescription className="mt-2 text-base leading-7">
                  سه قلم فارسی به‌صورت محلی میزبانی می‌شوند و از همین ابتدا در طراحی در دسترس‌اند.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <StatusItem label="زبان" value={foundation.language} />
                <StatusItem label="جهت" value="راست به چپ" />
                <StatusItem label="چارچوب" value="TanStack Start" />
                <StatusItem label="وضعیت" value="آماده" />
              </dl>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {foundationItems.map((item) => (
            <Card key={item.title} className="bg-card/65 transition-colors hover:bg-card">
              <CardHeader>
                <div className="mb-2 grid size-10 place-items-center rounded-xl bg-secondary text-primary">
                  <item.icon className="size-5" aria-hidden="true" />
                </div>
                <CardTitle className="text-xl">{item.title}</CardTitle>
                <CardDescription className="text-sm leading-7">{item.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>
    </main>
  )
}

function StatusItem({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="rounded-xl bg-muted/70 p-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium text-foreground">{value}</dd>
    </div>
  )
}

function HydrationDetails() {
  const [visible, setVisible] = useState(false)

  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? "پنهان‌کردن جزئیات" : "نمایش جزئیات"}
      </Button>
      {visible ? (
        <span className="text-sm text-muted-foreground" role="status">
          صفحه با موفقیت فعال شد.
        </span>
      ) : null}
    </div>
  )
}
