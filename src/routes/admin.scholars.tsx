import { createFileRoute, redirect, useRouterState } from "@tanstack/react-router"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { type FormEvent, useState } from "react"

import {
  ConfirmDelete,
  Field,
  FileField,
  type FileValue,
  LinesField,
  useContentAction,
  VisibilityBadge,
} from "@/components/dashboard/content-kit"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Notice } from "@/components/dashboard/user-badges"
import { Modal } from "@/components/patterns/modal"
import { Input, Label, Textarea } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { toFaDigits } from "@/lib/format"
import { can } from "@/modules/access"
import type { EducationEntry } from "@/modules/content/catalog"
import {
  createScholar,
  deleteScholar,
  listScholarsAdmin,
  type ScholarAdminItem,
  updateScholar,
} from "@/modules/content/scholars.functions"

/** اساتید — add a scholar with education and duties (requirement §3). */
export const Route = createFileRoute("/admin/scholars")({
  beforeLoad: ({ context }) => {
    if (!can(context.currentUser, "content:manage")) throw redirect({ to: "/admin" })
  },
  loader: () => listScholarsAdmin({ data: {} }),
  component: ScholarsPage,
})

interface Draft {
  id?: number
  name: string
  title: string
  bio: string
  education: EducationEntry[]
  duties: string[]
  image: FileValue | null
  legacyImage: string | null
  sortOrder: number
  published: boolean
}

const emptyDraft = (sortOrder: number): Draft => ({
  name: "",
  title: "",
  bio: "",
  education: [{ years: "", text: "" }],
  duties: [],
  image: null,
  legacyImage: null,
  sortOrder,
  published: true,
})

function toDraft(s: ScholarAdminItem): Draft {
  return {
    id: s.id,
    name: s.name,
    title: s.title,
    bio: s.bio,
    education: s.education.length ? s.education : [{ years: "", text: "" }],
    duties: s.duties,
    image: s.imageFileId ? { id: s.imageFileId, name: "تصویر فعلی" } : null,
    legacyImage: s.imageFileId ? null : s.image,
    sortOrder: s.sortOrder,
    published: s.published,
  }
}

function ScholarsPage() {
  const { currentUser } = Route.useRouteContext()
  const scholars = Route.useLoaderData()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { notice, busy, run } = useContentAction()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [removing, setRemoving] = useState<ScholarAdminItem | null>(null)

  async function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft) return
    const data = {
      name: draft.name,
      title: draft.title,
      bio: draft.bio,
      education: draft.education,
      duties: draft.duties,
      imageFileId: draft.image?.id ?? null,
      removeLegacyImage: !draft.legacyImage,
      sortOrder: draft.sortOrder,
      published: draft.published,
    }
    const id = draft.id
    const ok = await run(
      () => (id ? updateScholar({ data: { ...data, id } }) : createScholar({ data })),
      id ? `مشخصات «${draft.name}» ذخیره شد.` : `«${draft.name}» افزوده شد.`,
    )
    if (ok) setDraft(null)
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d))

  return (
    <DashboardShell user={currentUser} pathname={pathname} title="اساتید">
      {notice && !draft ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-body">
          استادانی که «نمایش در سایت» دارند، به همین ترتیب در صفحهٔ{" "}
          <a href="/savanih" className="text-accent-ink hover:underline">
            سوانح علمی
          </a>{" "}
          نمایش داده می‌شوند.
        </p>
        <button
          type="button"
          className="btn-solid h-11"
          onClick={() => setDraft(emptyDraft(scholars.length))}
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن استاد
        </button>
      </div>

      {scholars.length === 0 ? (
        <p className="panel p-6 text-body">هنوز استادی ثبت نشده است.</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {scholars.map((s) => (
            <li key={s.id} className="panel flex gap-4 p-4">
              {s.image ? (
                <img src={s.image} alt="" className="size-16 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="grid size-16 shrink-0 place-items-center rounded-full bg-accent-soft text-[20px] font-bold text-accent-ink">
                  {s.name.charAt(0)}
                </span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-bold">{s.name}</span>
                  <VisibilityBadge published={s.published} />
                </div>
                <span className="text-[12.5px] text-faint">{s.title}</span>
                <span className="text-[12px] text-faint">
                  ترتیب: {toFaDigits(s.sortOrder)} · تحصیلات: {toFaDigits(s.education.length)} ·
                  مسئولیت‌ها: {toFaDigits(s.duties.length)}
                </span>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    className="btn-more cursor-pointer py-1"
                    onClick={() => setDraft(toDraft(s))}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    ویرایش
                  </button>
                  <button
                    type="button"
                    className="btn-more cursor-pointer py-1 text-danger hover:border-danger hover:bg-danger-soft"
                    onClick={() => setRemoving(s)}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    حذف
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "ویرایش استاد" : "افزودن استاد"}
        closeLabel="انصراف"
        wide
        footer={
          <>
            <button
              type="button"
              className="btn-more cursor-pointer"
              onClick={() => setDraft(null)}
            >
              انصراف
            </button>
            <button type="submit" form="scholar-form" className="btn-solid" disabled={busy}>
              ذخیره
            </button>
          </>
        }
      >
        {draft ? (
          <form id="scholar-form" onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            {notice?.tone === "error" ? (
              <div className="sm:col-span-2">
                <Notice tone="error">{notice.text}</Notice>
              </div>
            ) : null}
            <Field label="نام" htmlFor="s-name">
              <Input
                id="s-name"
                required
                minLength={2}
                maxLength={191}
                value={draft.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>
            <Field label="عنوان / سمت" htmlFor="s-title" hint="زیر نام نمایش داده می‌شود.">
              <Input
                id="s-title"
                maxLength={191}
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label="شرح احوال" htmlFor="s-bio">
                <Textarea
                  id="s-bio"
                  required
                  minLength={10}
                  maxLength={5000}
                  value={draft.bio}
                  onChange={(e) => set("bio", e.target.value)}
                />
              </Field>
            </div>

            <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0 sm:col-span-2">
              <legend className="mb-1.5 text-meta font-bold text-ink">
                تحصیلات و مدارج آکادمیک
              </legend>
              {draft.education.map((row, i) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: rows have no identity of their own
                  key={i}
                  className="grid grid-cols-[130px_1fr_auto] items-center gap-2"
                >
                  <Input
                    aria-label={`سال‌های ردیف ${toFaDigits(i + 1)}`}
                    placeholder="۱۳۸۹ - ۱۳۹۳"
                    maxLength={40}
                    value={row.years}
                    onChange={(e) =>
                      set(
                        "education",
                        draft.education.map((r, j) =>
                          j === i ? { ...r, years: e.target.value } : r,
                        ),
                      )
                    }
                  />
                  <Input
                    aria-label={`مدرک ردیف ${toFaDigits(i + 1)}`}
                    placeholder="مدرک و محل تحصیل"
                    maxLength={300}
                    value={row.text}
                    onChange={(e) =>
                      set(
                        "education",
                        draft.education.map((r, j) =>
                          j === i ? { ...r, text: e.target.value } : r,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="icon-btn size-9 cursor-pointer"
                    aria-label={`حذف ردیف ${toFaDigits(i + 1)}`}
                    onClick={() =>
                      set(
                        "education",
                        draft.education.filter((_, j) => j !== i),
                      )
                    }
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn-more w-fit cursor-pointer py-1"
                onClick={() => set("education", [...draft.education, { years: "", text: "" }])}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                افزودن ردیف
              </button>
            </fieldset>

            <div className="sm:col-span-2">
              <LinesField
                label="مسئولیت‌های علمی و اجرایی"
                value={draft.duties}
                onChange={(v) => set("duties", v)}
              />
            </div>

            <FileField
              label="تصویر"
              kind="image"
              value={draft.image}
              previewUrl={draft.legacyImage}
              onClearPreview={() => set("legacyImage", null)}
              onChange={(v) => set("image", v)}
            />
            <div className="flex flex-col gap-4">
              <Field label="ترتیب نمایش" htmlFor="s-order" hint="عدد کوچک‌تر بالاتر می‌آید.">
                <Input
                  id="s-order"
                  type="number"
                  min={0}
                  max={999}
                  dir="ltr"
                  value={draft.sortOrder}
                  onChange={(e) => set("sortOrder", Number(e.target.value) || 0)}
                />
              </Field>
              <Label className="flex cursor-pointer items-center gap-3">
                <Switch checked={draft.published} onCheckedChange={(v) => set("published", v)} />
                نمایش در سایت
              </Label>
            </div>
          </form>
        ) : null}
      </Modal>

      <ConfirmDelete
        open={!!removing}
        title="حذف استاد"
        text={`«${removing?.name ?? ""}» و تصویر او برای همیشه حذف می‌شوند.`}
        busy={busy}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          const target = removing
          if (!target) return
          setRemoving(null)
          await run(() => deleteScholar({ data: { id: target.id } }), `«${target.name}» حذف شد.`)
        }}
      />
    </DashboardShell>
  )
}
