import { expect, test } from "./fixtures"

const SITE_TITLE = "مکتب توحید | پایگاه رسمی علمی، پژوهشی و معرفتی"

test("server-renders the Dari RTL document", async ({ page, request }) => {
  const response = await request.get("/")
  expect(response.ok()).toBeTruthy()
  const html = await response.text()
  expect(html).toContain('lang="fa-AF"')
  expect(html).toContain('dir="rtl"')

  await page.goto("/")
  await expect(page).toHaveTitle(SITE_TITLE)
  await expect(page.locator("html")).toHaveAttribute("lang", "fa-AF")
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "پایگاه رسمی نشر و اشاعۀ آثار علمی و معرفتی مکتب توحید",
    }),
  ).toBeVisible()
})

test("hydrates the question widget with the migrated reply", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "پاسخگویی مستقیم مکتب توحید" }).click()
  await page.getByPlaceholder("سوال خود را بنویسید...").fill("سلام")
  await page.getByRole("button", { name: "ارسال", exact: true }).click()
  await expect(page.getByText("پیام علمی شما دریافت شد.", { exact: false })).toBeVisible()
})

test("loads the local typography system", async ({ page }) => {
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)

  const bodyFont = await page.locator("body").evaluate((el) => getComputedStyle(el).fontFamily)
  const calligraphyFont = await page
    .locator(".sec-calli")
    .first()
    .evaluate((el) => getComputedStyle(el).fontFamily)

  expect(bodyFont).toContain("Kalameh")
  expect(calligraphyFont).toContain("Reyhan")
})

test("uses RTL direction and supports keyboard navigation", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("body")).toHaveCSS("direction", "rtl")

  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: /مکتب توحید — صفحه اصلی/ })).toBeFocused()
})

test("serves every migrated page", async ({ request }) => {
  for (const path of [
    "/savanih",
    "/mahdaviat",
    "/library",
    "/articles",
    "/articles/1",
    "/prayer",
    "/contact",
    "/auth",
    "/auth/forgot",
    "/auth/reset",
  ]) {
    const res = await request.get(path)
    expect(res.ok(), path).toBeTruthy()
  }
})

test("keeps the dashboard behind sign-in", async ({ page }) => {
  await page.goto("/admin")
  await expect(page).toHaveURL(/\/auth$/)
  await page.goto("/admin/approvals")
  await expect(page).toHaveURL(/\/auth$/)
})

test("never offers the admin role on signup", async ({ page }) => {
  await page.goto("/auth")
  await page.getByRole("tab", { name: "ایجاد حساب پژوهشگر" }).click()
  const roles = page.getByRole("radio")
  await expect(roles).toHaveCount(2)
  await expect(page.getByRole("radio", { name: /مدیر/ })).toHaveCount(0)
})

test("health endpoint returns the public contract", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.ok()).toBeTruthy()
  await expect(response.json()).resolves.toMatchObject({
    status: "ok",
    service: "maktab-tawhid-web",
  })
})
