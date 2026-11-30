import type { Page } from "@playwright/test"

import { expect, test } from "./fixtures"

/**
 * Milestone 3: dashboard content reaches the public pages with the
 * requirement §4 access rules. Needs migrated + seeded data and a seeded admin
 * (ADMIN_EMAIL / ADMIN_PASSWORD) as in CI; the admin part is skipped otherwise.
 */
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

/** A tiny but valid PDF (magic number checked on upload). */
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
)

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/auth")
  await page.getByLabel("آدرس ایمیل ثبت‌شده").fill(email)
  await page.getByLabel("گذرواژه (رمز عبور)").fill(password)
  await page.getByRole("button", { name: "ورود به پنل کاربری" }).click()
}

test("migrated content is served from the database", async ({ page }) => {
  await page.goto("/savanih")
  await expect(page.getByRole("button", { name: /استاد ابوبکر توحیدی/ })).toBeVisible()

  await page.goto("/mahdaviat")
  await expect(page.getByRole("heading", { name: /شمارۀ مسلسل ۲۴/ })).toBeVisible()

  await page.goto("/articles")
  await expect(
    page.getByRole("link", { name: /بررسی هماهنگی مبانی معرفت‌شناسی/ }).first(),
  ).toBeVisible()
})

test("rejects uploads from visitors", async ({ request }) => {
  const res = await request.post("/api/files", {
    multipart: { kind: "pdf", file: { name: "x.pdf", mimeType: "application/pdf", buffer: PDF } },
  })
  expect(res.status()).toBe(403)
})

test.describe("admin content", () => {
  test.describe.configure({ mode: "serial" })
  test.skip(!adminEmail || !adminPassword, "needs a seeded admin (ADMIN_EMAIL, ADMIN_PASSWORD)")

  test("a مکتبی book is hidden from visitors and downloadable by members", async ({
    page,
  }, testInfo) => {
    const title = `کتاب مکتبی آزمایشی ${testInfo.project.name} ${Date.now()}`

    await signIn(page, adminEmail as string, adminPassword as string)
    await expect(page).toHaveURL(/\/admin$/)
    await page.goto("/admin/library")
    await page.getByRole("button", { name: "افزودن کتاب" }).click()

    const dialog = page.getByRole("dialog")
    await dialog.getByLabel("عنوان کتاب").fill(title)
    await dialog.getByLabel("مؤلف").fill("بورد علمی")
    await dialog.getByLabel("خلاصه و شناسنامهٔ اثر").fill("خلاصهٔ کتاب برای آزمون.")
    await dialog.getByLabel("دسته‌بندی دسترسی").click()
    await page.getByRole("option", { name: /مکتبی/ }).click()
    await dialog
      .getByLabel("فایل PDF کتاب")
      .setInputFiles({ name: "book.pdf", mimeType: "application/pdf", buffer: PDF })
    await expect(dialog.getByRole("link", { name: "book.pdf" })).toBeVisible()
    await dialog.getByRole("button", { name: "ذخیره" }).click()
    await expect(page.getByRole("status")).toContainText("ذخیره شد")

    // Members see it and get the PDF.
    await page.goto("/library")
    const card = page.locator("article").filter({ hasText: title })
    await expect(card).toBeVisible()
    const href = await card.getByRole("link", { name: /دانلود PDF/ }).getAttribute("href")
    expect(href).toMatch(/^\/api\/files\/[0-9a-f-]+\?download=1$/)
    const download = await page.request.get(href as string)
    expect(download.status()).toBe(200)
    expect(download.headers()["content-type"]).toBe("application/pdf")

    // Visitors do not see it, and the file link sends them to sign in.
    await page.getByRole("button", { name: "خروج" }).click()
    await page.goto("/library")
    await expect(page.locator("article").filter({ hasText: title })).toHaveCount(0)
    await expect(page.getByText("ویژهٔ اعضای ثبت‌نام‌شده است")).toBeVisible()
    const anonymous = await page.request.get(href as string, { maxRedirects: 0 })
    expect(anonymous.status()).toBe(303)
    expect(anonymous.headers().location).toContain("/auth?redirect=")
  })
})
