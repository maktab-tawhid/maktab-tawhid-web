import { type Actor, canAny, type Permission } from "@/modules/access"

/**
 * The ten dashboard modules from requirement §7, in the document's order,
 * with the milestone that delivers each one (scope review, delivery plan).
 */
export const dashboardSections = [
  {
    slug: "approvals",
    label: "تأیید ثبت‌نام",
    task: "بررسی و تأیید یا رد کاربران جدید",
    permission: "users:manage",
    milestone: 2,
  },
  {
    slug: "users",
    label: "مدیریت کاربران",
    task: "تعریف کاربر و نقش (محقق، ناظر، مدیر)",
    permission: "users:manage",
    milestone: 2,
  },
  {
    slug: "poster",
    label: "پوستر",
    task: "تعویض پوستر صفحه اصلی",
    permission: "settings:manage",
    milestone: 5,
  },
  {
    slug: "messages",
    label: "پیام‌ها",
    task: "ایمیل، کامنت و پیام‌های دریافتی",
    permission: "messages:read",
    milestone: 5,
  },
  {
    slug: "chat",
    label: "چت زنده",
    task: "دریافت و پاسخ زنده",
    permission: "chat:reply",
    milestone: 6,
  },
  {
    slug: "scholars",
    label: "اساتید",
    task: "افزودن استاد با تحصیلات و مسئولیت‌ها",
    permission: "content:manage",
    milestone: 3,
  },
  {
    slug: "journal",
    label: "مجله",
    task: "آپلود مجله و مشخصات",
    permission: "content:manage",
    milestone: 3,
  },
  {
    slug: "library",
    label: "کتابخانه",
    task: "آپلود کتاب (مکتبی / عمومی)",
    permission: "content:manage",
    milestone: 3,
  },
  {
    slug: "articles",
    label: "مقالات",
    task: "آپلود مقاله (اعضا / عمومی) و بررسی مقالات ارسالی محققان",
    // Researchers see their own submissions here.
    permission: ["content:manage", "articles:submit"],
    milestone: 3,
  },
  {
    slug: "prayer",
    label: "اوقات نماز",
    task: "تنظیم زمان‌های نماز",
    permission: "settings:manage",
    milestone: 5,
  },
] as const satisfies readonly {
  slug: string
  label: string
  task: string
  /** One permission, or a list where any one is enough. */
  permission: Permission | readonly Permission[]
  milestone: number
}[]

export type DashboardSection = (typeof dashboardSections)[number]
export type DashboardSectionSlug = DashboardSection["slug"]

export function findSection(slug: string): DashboardSection | undefined {
  return dashboardSections.find((s) => s.slug === slug)
}

export function canOpenSection(
  actor: Actor | null | undefined,
  section: DashboardSection,
): boolean {
  const list: readonly Permission[] =
    typeof section.permission === "string" ? [section.permission] : section.permission
  return canAny(actor, list)
}
