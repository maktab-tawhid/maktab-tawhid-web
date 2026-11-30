import type { Page } from "@playwright/test"

import { kabulSolarDate } from "@/modules/settings/prayer-rules"

import { expect, test } from "./fixtures"

/**
 * Milestone 5 acceptance checks (scope contract):
 * - Messages: a contact form sent from the site appears in the inbox with its full text.
 * - Comments: a comment appears on the article only after an admin approves it.
 * - Prayer times: a change saved in the dashboard shows on the next page load.
 * - Poster: a new image uploaded in the dashboard replaces the home hero image.
 * Needs a seeded admin (ADMIN_EMAIL / ADMIN_PASSWORD), as in CI.
 *
 * Public forms drop submissions sent within 3 s of the form appearing, so the
 * tests wait before sending, like a person would.
 */
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

/** A 1×1 PNG. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
)

async function signIn(page: Page) {
  await page.goto("/auth")
  await page.getByLabel("آدرس ایمیل ثبت‌شده").fill(adminEmail as string)
  await page.getByLabel("گذرواژه (رمز عبور)").fill(adminPassword as string)
  await page.getByRole("button", { name: "ورود به پنل کاربری" }).click()
  await expect(page).toHaveURL(/\/admin$/)
}

test.describe("milestone 5", () => {
  test.describe.configure({ mode: "serial" })
  test.skip(!adminEmail || !adminPassword, "needs a seeded admin (ADMIN_EMAIL, ADMIN_PASSWORD)")

  test("a contact message reaches the inbox with its full text", async ({ page }, testInfo) => {
    const subject = `پرسش آزمایشی ${testInfo.project.name} ${Date.now()}`
    const body = "این متن کامل یک پیام آزمایشی است که باید بدون کم و کاست در داشبورد دیده شود."

    await page.goto("/contact")
    await page.getByLabel("نام و نام خانوادگی").fill("بازدیدکنندهٔ آزمایشی")
    await page.getByLabel("آدرس ایمیل شما").fill("visitor@example.org")
    await page.getByLabel("عنوان موضوع پیام").fill(subject)
    await page.getByLabel("محتوا و متن پیام").fill(body)
    await page.waitForTimeout(3200)
    await page.getByRole("button", { name: "ارسال پیام رسمی" }).click()
    await expect(page.getByRole("status")).toContainText("پیام شما دریافت شد")

    await signIn(page)
    await page.goto("/admin/messages")
    const item = page.getByTestId("inbox").getByRole("listitem").filter({ hasText: subject })
    await expect(item).toContainText(body)
    await expect(item).toContainText("تازه")
  })

  test("a comment shows on the article only after approval", async ({ page }, testInfo) => {
    const text = `دیدگاه آزمایشی ${testInfo.project.name} ${Date.now()}`

    await page.goto("/articles/1")
    await page.getByLabel("نام و نام خانوادگی شما").fill("خوانندهٔ آزمایشی")
    await page.getByLabel("آدرس ایمیل شما").fill("reader@example.org")
    await page.getByLabel("متن نظر یا پرسش علمی خود را در این بخش بنویسید...").fill(text)
    await page.waitForTimeout(3200)
    await page.getByRole("button", { name: "ارسال دیدگاه علمی" }).click()
    await expect(page.getByRole("status")).toContainText("پس از تأیید")
    await page.reload()
    await expect(page.getByText(text)).toHaveCount(0)

    await signIn(page)
    await page.goto("/admin/messages?kind=comment&status=pending")
    const item = page.getByTestId("inbox").getByRole("listitem").filter({ hasText: text })
    await item.getByRole("button", { name: "تأیید" }).click()
    await expect(page.getByRole("status")).toContainText("تأیید شد")

    await page.goto("/articles/1")
    await expect(page.getByText(text)).toBeVisible()
  })

  test("today's prayer times saved in the dashboard show on the site", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-desktop", "changes shared settings; run once")
    const { month, day } = kabulSolarDate()
    const fa = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d)

    await signIn(page)
    await page.goto(`/admin/prayer?month=${month}`)
    const times = {
      "اذان صبح": "04:41",
      "طلوع آفتاب": "06:07",
      "ظهر شرعی": "12:03",
      "غروب آفتاب": "17:01",
      "اذان مغرب": "17:19",
    }
    for (const [label, value] of Object.entries(times)) {
      await page.getByLabel(`${label}، روز ${fa(day)}`, { exact: true }).fill(value)
    }
    await page.getByRole("button", { name: /ذخیرهٔ ماه/ }).click()
    await expect(page.getByRole("status")).toContainText("ذخیره شد")

    await page.goto("/prayer")
    await expect(page.getByText(`اوقات امروز، ${fa(day)}`)).toBeVisible()
    await expect(page.getByRole("listitem").filter({ hasText: "اذان صبح" })).toContainText("۰۴:۴۱")
  })

  test("a new poster image replaces the home hero image", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-desktop", "changes shared settings; run once")
    await signIn(page)
    await page.goto("/admin/poster")
    await page.getByLabel("تصویر پوستر").setInputFiles({
      name: "poster.png",
      mimeType: "image/png",
      buffer: PNG,
    })
    await page.getByRole("button", { name: "ذخیره" }).click()
    await expect(page.getByRole("status")).toContainText("پوستر تازه")

    await page.goto("/")
    const hero = page.locator(".hero .hero-art img")
    await expect(hero).toHaveAttribute("src", /^\/api\/files\/[0-9a-f-]+$/)

    // Put the built-in image back so other runs start from the default.
    await page.goto("/admin/poster")
    await page.getByRole("button", { name: "بازگشت به تصویر پیش‌فرض" }).click()
    await expect(page.getByRole("status")).toContainText("پیش‌فرض")
  })
})
