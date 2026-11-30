import { expect, test } from "./fixtures"

/**
 * Signup → pending → admin approval → login (requirement §1).
 * Needs a migrated database and a seeded admin (ADMIN_EMAIL / ADMIN_PASSWORD),
 * as in CI; skipped otherwise.
 */
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

test.describe.configure({ mode: "serial" })
test.skip(!adminEmail || !adminPassword, "needs a seeded admin (ADMIN_EMAIL, ADMIN_PASSWORD)")

test("a researcher signs up, waits for approval, then signs in", async ({ page }, testInfo) => {
  const email = `researcher-${testInfo.project.name}-${Date.now()}@example.org`
  const password = "researcher-password-1"

  // 1. Sign up as a researcher.
  await page.goto("/auth")
  await page.getByRole("tab", { name: "ایجاد حساب پژوهشگر" }).click()
  await page.getByLabel("نام و نام خانوادگی").fill("محقق آزمایشی")
  await page.getByLabel("آدرس ایمیل آکادمیک یا شخصی").fill(email)
  await page.getByLabel("تعیین رمز عبور").fill(password)
  await page.getByRole("checkbox").check()
  await page.getByRole("button", { name: "ثبت‌نام و ایجاد حساب کاربری" }).click()
  await expect(page.getByRole("status")).toContainText("پس از بررسی و تأیید مدیر")

  // 2. Login is refused while pending.
  await page.getByRole("tab", { name: "ورود به سیستم" }).click()
  await page.getByLabel("آدرس ایمیل ثبت‌شده").fill(email)
  await page.getByLabel("گذرواژه (رمز عبور)").fill(password)
  await page.getByRole("button", { name: "ورود به پنل کاربری" }).click()
  await expect(page.getByRole("alert")).toContainText("در انتظار تأیید")

  // 3. The admin approves it.
  await page.getByLabel("آدرس ایمیل ثبت‌شده").fill(adminEmail as string)
  await page.getByLabel("گذرواژه (رمز عبور)").fill(adminPassword as string)
  await page.getByRole("button", { name: "ورود به پنل کاربری" }).click()
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto("/admin/approvals")
  const card = page.getByTestId("pending-user").filter({ hasText: email })
  await card.getByRole("button", { name: "تأیید" }).click()
  await expect(page.getByRole("status")).toContainText("تأیید شد")
  await page.getByRole("button", { name: "خروج" }).click()
  await expect(page).toHaveURL(/\/$/)

  // 4. The researcher can now sign in and lands on the public site.
  await page.goto("/auth")
  await page.getByLabel("آدرس ایمیل ثبت‌شده").fill(email)
  await page.getByLabel("گذرواژه (رمز عبور)").fill(password)
  await page.getByRole("button", { name: "ورود به پنل کاربری" }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole("button", { name: "خروج" })).toBeVisible()

  // 5. Researchers reach only "my articles" in the dashboard (milestone 3).
  await expect(page.getByRole("link", { name: "مقالات من" })).toBeVisible()
  await page.goto("/admin/users")
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole("link", { name: "مدیریت کاربران" })).toHaveCount(0)
})
