import type { Page } from "@playwright/test"

import { expect, test } from "./fixtures"

/**
 * Milestones 3–4: dashboard content reaches the public pages, and every row of
 * the requirement §4 access table holds for members and for visitors.
 * Needs migrated + seeded data and a seeded admin (ADMIN_EMAIL /
 * ADMIN_PASSWORD) as in CI; the admin part is skipped otherwise.
 *
 * | page      | content          | members         | visitors        |
 * | --------- | ---------------- | --------------- | --------------- |
 * | مهدویت    | issue + details  | read + download | read only       |
 * | کتابخانه  | مکتبی books      | view + download | no access       |
 * | کتابخانه  | عمومی books      | view + download | view + download |
 * | مقالات    | members articles | view            | no access       |
 * | مقالات    | public articles  | view            | view            |
 */
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

/** A one-page PDF (valid magic number; pdf.js renders it). */
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
)
const pdfFile = (name: string) => ({ name, mimeType: "application/pdf", buffer: PDF })

async function signIn(page: Page) {
  await page.goto("/auth")
  await page.getByLabel("آدرس ایمیل ثبت‌شده").fill(adminEmail as string)
  await page.getByLabel("گذرواژه (رمز عبور)").fill(adminPassword as string)
  await page.getByRole("button", { name: "ورود به پنل کاربری" }).click()
  await expect(page).toHaveURL(/\/admin$/)
}

async function signOut(page: Page) {
  await page.goto("/")
  await page.getByRole("button", { name: "خروج" }).click()
  await expect(page.getByRole("button", { name: "خروج" })).toHaveCount(0)
}

async function chooseOption(page: Page, label: string, option: RegExp) {
  await page.getByRole("dialog").getByLabel(label).click()
  await page.getByRole("option", { name: option }).click()
}

async function saveDialog(page: Page, expected: string) {
  await page.getByRole("dialog").getByRole("button", { name: "ذخیره" }).click()
  await expect(page.getByRole("status")).toContainText(expected)
}

async function createBook(page: Page, title: string, audience: "مکتبی" | "عمومی") {
  await page.goto("/admin/library")
  await page.getByRole("button", { name: "افزودن کتاب" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("عنوان کتاب").fill(title)
  await dialog.getByLabel("مؤلف").fill("بورد علمی")
  await dialog.getByLabel("خلاصه و شناسنامهٔ اثر").fill("خلاصهٔ کتاب برای آزمون.")
  await chooseOption(page, "دسته‌بندی دسترسی", new RegExp(audience))
  await dialog.getByLabel("فایل PDF کتاب").setInputFiles(pdfFile("book.pdf"))
  await expect(dialog.getByRole("link", { name: "book.pdf" })).toBeVisible()
  await saveDialog(page, "ذخیره شد")
}

async function createIssue(page: Page, number: number, title: string) {
  await page.goto("/admin/journal")
  await page.getByRole("button", { name: "افزودن شماره" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("شمارهٔ مسلسل").fill(String(number))
  await dialog.getByLabel("عنوان", { exact: true }).fill(title)
  await dialog.getByLabel("معرفی شماره").fill("معرفی این شماره برای آزمون خودکار.")
  await dialog.getByLabel("فایل PDF مجله").setInputFiles(pdfFile("issue.pdf"))
  await expect(dialog.getByRole("link", { name: "issue.pdf" })).toBeVisible()
  await saveDialog(page, "ذخیره شد")
}

/** Creates a published article and returns its public path. */
async function createArticle(page: Page, title: string, audience: "ویژهٔ اعضا" | "عمومی") {
  await page.goto("/admin/articles")
  await page.getByRole("button", { name: "افزودن مقاله" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("عنوان مقاله").fill(title)
  await dialog.getByLabel("نویسنده").fill("بورد پژوهش")
  await chooseOption(page, "دسته‌بندی دسترسی", new RegExp(audience))
  await dialog.getByLabel("چکیده").fill("چکیدهٔ این مقاله برای آزمون خودکار نوشته شده است.")
  await dialog.getByLabel("متن کامل").fill("متن کامل این مقاله برای آزمون خودکار نوشته شده است.")
  await saveDialog(page, "منتشر شد")
  await page.goto("/admin/articles?status=published")
  const item = page.getByRole("listitem").filter({ hasText: title })
  const href = await item.getByRole("link", { name: "مشاهده" }).getAttribute("href")
  expect(href).toMatch(/^\/articles\/\d+$/)
  return href as string
}

test("migrated content is served from the database", async ({ page }) => {
  await page.goto("/savanih")
  await expect(page.getByRole("button", { name: /استاد ابوبکر توحیدی/ })).toBeVisible()

  await page.goto("/mahdaviat")
  await expect(page.getByRole("heading", { name: /شمارۀ مسلسل ۲۴/ })).toBeVisible()

  // §4 row 5: public articles are open to visitors.
  await page.goto("/articles")
  await expect(
    page.getByRole("link", { name: /بررسی هماهنگی مبانی معرفت‌شناسی/ }).first(),
  ).toBeVisible()
})

test("rejects uploads and forged reader links from visitors", async ({ request }) => {
  const upload = await request.post("/api/files", {
    multipart: { kind: "pdf", file: pdfFile("x.pdf") },
  })
  expect(upload.status()).toBe(403)

  const forged = await request.get(
    "/api/files/0f8fad5b-d9cb-469f-a165-70867728950e?read=1&exp=9999999999&sig=forged",
  )
  expect([403, 404]).toContain(forged.status())
})

test.describe("requirement §4 access table", () => {
  test.describe.configure({ mode: "serial" })
  test.skip(!adminEmail || !adminPassword, "needs a seeded admin (ADMIN_EMAIL, ADMIN_PASSWORD)")

  test("journal: members read and download, visitors only read", async ({ page }, testInfo) => {
    // Separate number bands per browser project so parallel runs don't collide.
    const band = testInfo.project.name.includes("mobile") ? 9500 : 9000
    const number = band + (Date.now() % 499)
    const title = `شمارهٔ آزمایشی ${number}`

    await signIn(page)
    await createIssue(page, number, title)

    // Member: reader and download.
    await page.goto(`/mahdaviat/${number}`)
    await expect(page.getByRole("img", { name: new RegExp(title) })).toBeVisible()
    const download = page.getByRole("link", { name: /دانلود نسخه PDF/ })
    const href = (await download.getAttribute("href")) as string
    const file = await page.request.get(href)
    expect(file.status()).toBe(200)
    expect(file.headers()["content-disposition"]).toContain("attachment")

    // Visitor: reader works through a signed link, no download anywhere.
    await signOut(page)
    const readResponse = page.waitForResponse((r) => r.url().includes("read=1"))
    await page.goto(`/mahdaviat/${number}`)
    const read = await readResponse
    expect([200, 206]).toContain(read.status())
    expect(read.headers()["content-disposition"]).toBe("inline")
    await expect(page.getByRole("img", { name: new RegExp(title) })).toBeVisible()
    await expect(page.getByRole("link", { name: /دانلود نسخه PDF/ })).toHaveCount(0)

    // The plain file URL asks a visitor to sign in; a tampered reader link is refused.
    const plain = await page.request.get(href, { maxRedirects: 0 })
    expect(plain.status()).toBe(303)
    const tampered = new URL(read.url())
    tampered.searchParams.set("exp", String(Number(tampered.searchParams.get("exp")) + 60))
    const refused = await page.request.get(tampered.pathname + tampered.search)
    expect(refused.status()).toBe(403)
  })

  test("مکتبی books: members only; عمومی books: everyone", async ({ page }, testInfo) => {
    const stamp = `${testInfo.project.name} ${Date.now()}`
    const maktabi = `کتاب مکتبی آزمایشی ${stamp}`
    const general = `کتاب عمومی آزمایشی ${stamp}`

    await signIn(page)
    await createBook(page, maktabi, "مکتبی")
    await createBook(page, general, "عمومی")

    // Member sees both and downloads the مکتبی PDF.
    await page.goto("/library")
    const maktabiCard = page.locator("article").filter({ hasText: maktabi })
    await expect(maktabiCard).toBeVisible()
    const maktabiHref = (await maktabiCard
      .getByRole("link", { name: /دانلود PDF/ })
      .getAttribute("href")) as string
    expect(maktabiHref).toMatch(/^\/api\/files\/[0-9a-f-]+\?download=1$/)
    expect((await page.request.get(maktabiHref)).status()).toBe(200)
    const generalHref = (await page
      .locator("article")
      .filter({ hasText: general })
      .getByRole("link", { name: /دانلود PDF/ })
      .getAttribute("href")) as string

    // Visitor: no مکتبی book, its file asks to sign in; the عمومی book downloads.
    await signOut(page)
    await page.goto("/library")
    await expect(page.locator("article").filter({ hasText: maktabi })).toHaveCount(0)
    await expect(page.getByText("ویژهٔ اعضای ثبت‌نام‌شده است")).toBeVisible()
    const blocked = await page.request.get(maktabiHref, { maxRedirects: 0 })
    expect(blocked.status()).toBe(303)
    expect(blocked.headers().location).toContain("/auth?redirect=")
    await expect(page.locator("article").filter({ hasText: general })).toBeVisible()
    expect((await page.request.get(generalHref)).status()).toBe(200)
  })

  test("members' articles: members view, visitors are asked to sign in", async ({
    page,
  }, testInfo) => {
    const title = `مقالهٔ ویژهٔ اعضا ${testInfo.project.name} ${Date.now()}`

    await signIn(page)
    const path = await createArticle(page, title, "ویژهٔ اعضا")
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()

    await signOut(page)
    await page.goto("/articles")
    await expect(page.getByRole("link", { name: title })).toHaveCount(0)
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1, name: "مقالهٔ ویژهٔ اعضا" })).toBeVisible()
    await expect(page.getByText(title)).toHaveCount(0)
  })
})
