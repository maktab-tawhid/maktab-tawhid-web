import { expect, test } from "./fixtures"

test("server-renders the Dari RTL document", async ({ page, request }) => {
  const response = await request.get("/")
  expect(response.ok()).toBeTruthy()
  const html = await response.text()
  expect(html).toContain('lang="fa-AF"')
  expect(html).toContain('dir="rtl"')

  await page.goto("/")
  await expect(page).toHaveTitle("مکتب توحید")
  await expect(page.locator("html")).toHaveAttribute("lang", "fa-AF")
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
})

test("hydrates interactive foundation details", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "نمایش جزئیات" }).click()
  await expect(page.getByRole("status")).toHaveText("صفحه با موفقیت فعال شد.")
})

test("loads the local typography system", async ({ page }) => {
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)

  const bodyFont = await page
    .locator("body")
    .evaluate((element) => getComputedStyle(element).fontFamily)
  const displayFont = await page
    .getByTestId("leila-sample")
    .evaluate((element) => getComputedStyle(element).fontFamily)
  const calligraphyFont = await page
    .getByTestId("reyhan-sample")
    .evaluate((element) => getComputedStyle(element).fontFamily)

  expect(bodyFont).toContain("Samim")
  expect(displayFont).toContain("Leila")
  expect(calligraphyFont).toContain("Reyhan")
})

test("uses RTL direction and supports keyboard navigation", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("body")).toHaveCSS("direction", "rtl")

  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: /بررسی سلامت سامانه/ })).toBeFocused()
})

test("health endpoint returns the public contract", async ({ request }) => {
  const response = await request.get("/api/health")
  expect(response.ok()).toBeTruthy()
  await expect(response.json()).resolves.toMatchObject({
    status: "ok",
    service: "maktab-tawhid-web",
  })
})
