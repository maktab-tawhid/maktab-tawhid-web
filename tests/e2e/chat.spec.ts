import { expect, test } from "./fixtures"

/**
 * Milestone 6 acceptance check (scope contract): a visitor's chat message
 * reaches an open dashboard within 5 seconds, and the reply reaches the
 * visitor within 5 seconds — delivered over the chat WebSocket. Needs a seeded admin (ADMIN_EMAIL / ADMIN_PASSWORD).
 */
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD

test.skip(!adminEmail || !adminPassword, "needs a seeded admin (ADMIN_EMAIL, ADMIN_PASSWORD)")

test("chat messages arrive both ways within 5 seconds", async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-desktop", "two browsers; run once")
  const stamp = Date.now()
  const visitorName = `بازدیدکننده ${stamp}`
  const question = `سلام، پرسش آزمایشی ${stamp}`
  const answer = `پاسخ آزمایشی ${stamp}`

  // Admin keeps the chat dashboard open.
  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await admin.goto("/auth")
  await admin.getByLabel("آدرس ایمیل ثبت‌شده").fill(adminEmail as string)
  await admin.getByLabel("گذرواژه (رمز عبور)").fill(adminPassword as string)
  await admin.getByRole("button", { name: "ورود به پنل کاربری" }).click()
  await expect(admin).toHaveURL(/\/admin$/)
  await admin.goto("/admin/chat")
  // The page's WebSocket is up (this is what makes the admin "online").
  await expect(admin.getByText("زنده", { exact: true })).toBeVisible({ timeout: 10_000 })

  // Visitor opens the widget, gives a name and asks.
  const visitorContext = await browser.newContext()
  const visitor = await visitorContext.newPage()
  await visitor.goto("/")
  await visitor.getByRole("button", { name: "پاسخگویی مستقیم مکتب توحید" }).click()
  const widget = visitor.getByRole("dialog", { name: "پاسخگویی مستقیم مکتب توحید" })
  await widget.getByPlaceholder("نام شما").fill(visitorName)
  await widget.getByPlaceholder("سوال خود را بنویسید...").fill(question)
  await visitor.waitForTimeout(3200) // the bot check drops instant submissions
  await widget.getByRole("button", { name: "ارسال" }).click()
  await expect(widget.getByText(question)).toBeVisible()

  // Within 5 s the conversation shows up on the dashboard.
  const item = admin.getByTestId("chat-list").getByRole("button", { name: new RegExp(visitorName) })
  await expect(item).toBeVisible({ timeout: 5000 })
  await item.click()
  await expect(admin.getByTestId("chat-thread").getByText(question)).toBeVisible()

  // The admin replies; within 5 s the visitor sees it.
  await admin.getByLabel("پاسخ شما").fill(answer)
  await admin.getByRole("button", { name: "ارسال" }).click()
  await expect(widget.getByText(answer)).toBeVisible({ timeout: 5000 })

  // The conversation survives a reload (cookie).
  await visitor.reload()
  await visitor.getByRole("button", { name: "پاسخگویی مستقیم مکتب توحید" }).click()
  await expect(visitor.getByText(answer)).toBeVisible()

  await adminContext.close()
  await visitorContext.close()
})
