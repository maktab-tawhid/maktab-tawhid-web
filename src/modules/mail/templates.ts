/**
 * Transactional email templates (Dari, right to left). Pure functions so they
 * can be unit-tested; sending lives in src/server/mail/mailer.server.ts.
 */

export interface EmailMessage {
  subject: string
  html: string
  text: string
}

const SITE = "مکتب توحید"

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

interface LayoutInput {
  heading: string
  paragraphs: string[]
  action?: { label: string; url: string }
  footnote?: string
}

/** Table-based layout so it renders in Gmail, Outlook and phone mail apps. */
function layout({ heading, paragraphs, action, footnote }: LayoutInput): {
  html: string
  text: string
} {
  const body = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:2;color:#3a4651">${escapeHtml(p)}</p>`,
    )
    .join("")
  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#1476bb;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 26px;border-radius:99px">${escapeHtml(action.label)}</a></p>
       <p style="margin:0 0 14px;font-size:12px;line-height:1.9;color:#66717b;direction:ltr;text-align:right;word-break:break-all">${escapeHtml(action.url)}</p>`
    : ""
  const foot = footnote
    ? `<p style="margin:18px 0 0;font-size:12.5px;line-height:1.9;color:#66717b">${escapeHtml(footnote)}</p>`
    : ""

  const html = `<!doctype html>
<html lang="fa-AF" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;background:#f6f8fa;font-family:Tahoma,'Segoe UI',Arial,sans-serif;direction:rtl;text-align:right">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f8fa;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #dde3e8;border-radius:18px 18px 18px 6px">
<tr><td style="background:#0c2740;color:#ffffff;padding:18px 28px;border-radius:18px 18px 0 0;font-size:18px;font-weight:700">${SITE}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.7;color:#17212b">${escapeHtml(heading)}</h1>
${body}${button}${foot}
</td></tr></table>
<p style="margin:16px 0 0;font-size:11.5px;color:#66717b">${SITE} · این پیام به‌صورت خودکار ارسال شده است.</p>
</td></tr></table></body></html>`

  const text = [
    heading,
    "",
    ...paragraphs,
    ...(action ? ["", `${action.label}: ${action.url}`] : []),
    ...(footnote ? ["", footnote] : []),
    "",
    `— ${SITE}`,
  ].join("\n")

  return { html, text }
}

export function accountApprovedEmail(input: { name: string; loginUrl: string }): EmailMessage {
  return {
    subject: `حساب شما در ${SITE} تأیید شد`,
    ...layout({
      heading: "حساب شما فعال شد",
      paragraphs: [
        `${input.name} گرامی، سلام.`,
        "درخواست ثبت‌نام شما بررسی و تأیید شد. اکنون می‌توانید با ایمیل و رمز عبوری که هنگام ثبت‌نام انتخاب کردید وارد شوید.",
      ],
      action: { label: "ورود به پایگاه", url: input.loginUrl },
    }),
  }
}

export function accountRejectedEmail(input: {
  name: string
  reason?: string | null
}): EmailMessage {
  const paragraphs = [
    `${input.name} گرامی، سلام.`,
    "درخواست ثبت‌نام شما در پایگاه علمی مکتب توحید تأیید نشد.",
  ]
  if (input.reason?.trim()) paragraphs.push(`توضیح دبیرخانه: ${input.reason.trim()}`)
  paragraphs.push("برای پیگیری می‌توانید از صفحهٔ «تماس با ما» با دبیرخانه مکاتبه کنید.")
  return {
    subject: `نتیجهٔ بررسی ثبت‌نام در ${SITE}`,
    ...layout({ heading: "نتیجهٔ بررسی ثبت‌نام", paragraphs }),
  }
}

export function passwordResetEmail(input: { name: string; resetUrl: string }): EmailMessage {
  return {
    subject: `بازیابی رمز عبور ${SITE}`,
    ...layout({
      heading: "بازیابی رمز عبور",
      paragraphs: [
        `${input.name} گرامی، سلام.`,
        "برای تعیین رمز عبور جدید روی دکمهٔ زیر بزنید. این پیوند تا یک ساعت معتبر است و فقط یک بار کار می‌کند.",
      ],
      action: { label: "تعیین رمز عبور جدید", url: input.resetUrl },
      footnote:
        "اگر شما این درخواست را نداده‌اید، این پیام را نادیده بگیرید؛ رمز عبور شما تغییری نمی‌کند.",
    }),
  }
}

export function accountCreatedEmail(input: {
  name: string
  roleLabel: string
  resetUrl: string
}): EmailMessage {
  return {
    subject: `حساب کاربری شما در ${SITE} ساخته شد`,
    ...layout({
      heading: "به پایگاه مکتب توحید خوش آمدید",
      paragraphs: [
        `${input.name} گرامی، سلام.`,
        `مدیر سامانه برای شما حساب کاربری با نقش «${input.roleLabel}» ساخته است. برای شروع، رمز عبور خود را تعیین کنید.`,
      ],
      action: { label: "تعیین رمز عبور", url: input.resetUrl },
      footnote:
        "این پیوند تا یک ساعت معتبر است. پس از آن می‌توانید از «رمز خود را فراموش کرده‌اید؟» در صفحهٔ ورود استفاده کنید.",
    }),
  }
}

export function newSignupAdminEmail(input: {
  applicantName: string
  applicantEmail: string
  roleLabel: string
  reviewUrl: string
}): EmailMessage {
  return {
    subject: `ثبت‌نام جدید در انتظار تأیید: ${input.applicantName}`,
    ...layout({
      heading: "ثبت‌نام جدید در انتظار تأیید",
      paragraphs: [
        `نام: ${input.applicantName}`,
        `ایمیل: ${input.applicantEmail}`,
        `نقش درخواستی: ${input.roleLabel}`,
      ],
      action: { label: "بررسی در داشبورد", url: input.reviewUrl },
    }),
  }
}

/* -------------------------------------------------- Article submissions (M3) */

export function articleSubmittedAdminEmail(input: {
  authorName: string
  title: string
  reviewUrl: string
}): EmailMessage {
  return {
    subject: `مقالهٔ تازه برای بررسی: ${input.title}`,
    ...layout({
      heading: "مقالهٔ تازه در انتظار بررسی",
      paragraphs: [`عنوان: ${input.title}`, `فرستنده: ${input.authorName}`],
      action: { label: "بررسی در داشبورد", url: input.reviewUrl },
    }),
  }
}

export function articlePublishedEmail(input: {
  name: string
  title: string
  articleUrl: string
}): EmailMessage {
  return {
    subject: `مقالهٔ شما در ${SITE} منتشر شد`,
    ...layout({
      heading: "مقالهٔ شما منتشر شد",
      paragraphs: [
        `${input.name} گرامی، سلام.`,
        `مقالهٔ «${input.title}» بررسی و در بخش مقالات پایگاه منتشر شد.`,
      ],
      action: { label: "مشاهدهٔ مقاله", url: input.articleUrl },
    }),
  }
}

export function articleRejectedEmail(input: {
  name: string
  title: string
  note?: string | null
  dashboardUrl: string
}): EmailMessage {
  const paragraphs = [
    `${input.name} گرامی، سلام.`,
    `مقالهٔ «${input.title}» در این مرحله برای انتشار پذیرفته نشد.`,
  ]
  if (input.note?.trim()) paragraphs.push(`نظر داور: ${input.note.trim()}`)
  paragraphs.push("می‌توانید مقاله را اصلاح و دوباره برای بررسی ارسال کنید.")
  return {
    subject: `نتیجهٔ بررسی مقاله در ${SITE}`,
    ...layout({
      heading: "نتیجهٔ بررسی مقاله",
      paragraphs,
      action: { label: "مقالات من", url: input.dashboardUrl },
    }),
  }
}

/* ------------------------------------------------------------ Inbox (M5) */

export function newContactMessageAdminEmail(input: {
  name: string
  email: string
  subject: string
  message: string
  inboxUrl: string
}): EmailMessage {
  return {
    subject: `پیام تازه از سایت: ${input.subject}`,
    ...layout({
      heading: "پیام تازه از فرم تماس",
      paragraphs: [
        `فرستنده: ${input.name} (${input.email})`,
        `موضوع: ${input.subject}`,
        input.message,
      ],
      action: { label: "مشاهده در داشبورد", url: input.inboxUrl },
      footnote: "برای پاسخ، در داشبورد روی «پاسخ با ایمیل» بزنید.",
    }),
  }
}

/* -------------------------------------------------------- Live chat (M6) */

export function newChatAdminEmail(input: {
  name: string
  email: string | null
  message: string
  chatUrl: string
}): EmailMessage {
  return {
    subject: `گفتگوی تازه در سایت: ${input.name}`,
    ...layout({
      heading: "گفتگوی تازه در انتظار پاسخ",
      paragraphs: [
        `بازدیدکننده: ${input.name}${input.email ? ` (${input.email})` : ""}`,
        input.message,
      ],
      action: { label: "پاسخ در داشبورد", url: input.chatUrl },
      footnote:
        "این ایمیل فقط یک بار برای هر گفتگو و وقتی هیچ مدیری در داشبورد نیست فرستاده می‌شود.",
    }),
  }
}
