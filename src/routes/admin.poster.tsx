import { createFileRoute, redirect, useRouter, useRouterState } from "@tanstack/react-router"
import { RotateCcw, Save } from "lucide-react"
import { useState } from "react"

import { Field, FileField, type FileValue } from "@/components/dashboard/content-kit"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { Input } from "@/components/ui/input"
import { can } from "@/modules/access"
import { home } from "@/modules/content"
import { fileUrl } from "@/modules/media"
import { getPoster, setPoster } from "@/modules/settings/settings.functions"

/**
 * پوستر — replace the home page hero image (requirement §2; scope default G8:
 * the image only, the headline and buttons stay as they are).
 */
export const Route = createFileRoute("/admin/poster")({
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "settings:manage")) throw redirect({ to: "/admin" })
  },
  loader: () => getPoster({ data: {} }),
  component: PosterPage,
})

function PosterPage() {
  const { currentUser } = Route.useRouteContext()
  const poster = Route.useLoaderData()
  const router = useRouter()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [file, setFile] = useState<FileValue | null>(
    poster.fileId ? { id: poster.fileId, name: "پوستر فعلی" } : null,
  )
  const [alt, setAlt] = useState(poster.alt ?? "")
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null)

  const preview = file ? fileUrl(file.id) : home.hero.image
  const changed = (file?.id ?? null) !== poster.fileId || alt !== (poster.alt ?? "")

  async function save(fileId: string | null, okText: string) {
    setBusy(true)
    setNotice(null)
    try {
      const result = await setPoster({ data: { fileId, alt: fileId ? alt : "" } })
      if (!result.ok) {
        setNotice({ tone: "error", text: "تصویر معتبر نیست. دوباره بارگذاری کنید." })
        return
      }
      setNotice({ tone: "ok", text: okText })
      await router.invalidate()
    } catch {
      setNotice({ tone: "error", text: "ذخیره نشد. صفحه را تازه کنید و دوباره تلاش کنید." })
    } finally {
      setBusy(false)
    }
  }

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="پوستر صفحهٔ اصلی">
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="panel flex flex-col gap-3 p-5">
          <h2 className="text-[15px]">پیش‌نمایش</h2>
          {/* Same frame as the home hero, so the crop matches the site. */}
          <div className="hero-art-wrap">
            <div className="hero-art">
              <img src={preview} alt={alt || home.hero.imageAlt} />
            </div>
          </div>
          <p className="text-[12.5px] text-faint">
            عنوان، متن و دکمه‌های بالای صفحهٔ اصلی ثابت می‌مانند؛ فقط تصویر عوض می‌شود.
          </p>
        </section>

        <section className="panel flex flex-col gap-4 p-5">
          <FileField
            label="تصویر پوستر"
            kind="image"
            value={file}
            onChange={setFile}
            hint="تصویر افقی، حداقل ۱۶۰۰ پیکسل عرض؛ JPG، PNG یا WebP تا ۵ مگابایت."
          />
          <Field label="توضیح تصویر (برای نابینایان)" htmlFor="p-alt">
            <Input
              id="p-alt"
              maxLength={200}
              value={alt}
              disabled={!file}
              placeholder={home.hero.imageAlt}
              onChange={(e) => setAlt(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-solid h-11"
              disabled={busy || !changed}
              onClick={() =>
                save(
                  file?.id ?? null,
                  file ? "پوستر تازه در صفحهٔ اصلی قرار گرفت." : "تصویر پیش‌فرض برگشت.",
                )
              }
            >
              <Save className="size-4" aria-hidden="true" />
              ذخیره
            </button>
            {poster.fileId ? (
              <button
                type="button"
                className="btn-more cursor-pointer"
                disabled={busy}
                onClick={() => {
                  setFile(null)
                  void save(null, "تصویر پیش‌فرض برگشت.")
                }}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                بازگشت به تصویر پیش‌فرض
              </button>
            ) : null}
          </div>
        </section>
      </div>
    </DashboardShell>
  )
}
