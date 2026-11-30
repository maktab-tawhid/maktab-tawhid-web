/**
 * Enumerations for dashboard-managed content (requirement §3, §4). Pure and
 * dependency-free: the database schema imports this file by relative path.
 *
 * Two axes on books and articles:
 * - topic: the subject filter on the public page (unchanged from the old site).
 * - audience: who may see/download it (requirement §4 access table).
 */

/* --------------------------------------------------------------- Scholars */
export interface EducationEntry {
  years: string
  text: string
}

/* ---------------------------------------------------------------- Journal */
export const journalTopics = ["kalam", "entezar"] as const
export type JournalTopic = (typeof journalTopics)[number]
export const journalTopicLabels: Record<JournalTopic, string> = {
  kalam: "مباحث کلامی",
  entezar: "فلسفه انتظار",
}

/* ------------------------------------------------------------------ Books */
export const bookTopics = ["kalam", "falsafe", "tarikh"] as const
export type BookTopic = (typeof bookTopics)[number]
export const bookTopicLabels: Record<BookTopic, string> = {
  kalam: "کلام و عقاید",
  falsafe: "فلسفه و منطق",
  tarikh: "تاریخ و حدیث",
}

/** §4: مکتبی = members only (visitors have no access); عمومی = everyone. */
export const bookAudiences = ["maktabi", "general"] as const
export type BookAudience = (typeof bookAudiences)[number]
export const bookAudienceLabels: Record<BookAudience, string> = {
  maktabi: "مکتبی (ویژهٔ اعضا)",
  general: "عمومی",
}

/* --------------------------------------------------------------- Articles */
export const articleTopics = ["kalam", "falsafe", "sociology"] as const
export type ArticleTopic = (typeof articleTopics)[number]
export const articleTopicLabels: Record<ArticleTopic, string> = {
  kalam: "کلام تطبیقی",
  falsafe: "فلسفه مضاف",
  sociology: "جامعه‌شناسی علمی",
}

/** §4: اعضا = members only; عمومی = everyone. */
export const articleAudiences = ["members", "public"] as const
export type ArticleAudience = (typeof articleAudiences)[number]
export const articleAudienceLabels: Record<ArticleAudience, string> = {
  members: "ویژهٔ اعضا",
  public: "عمومی",
}

/**
 * Researcher submissions start pending; admins publish or reject them.
 * Articles an admin creates are published immediately.
 */
export const articleStatuses = ["pending", "published", "rejected"] as const
export type ArticleStatus = (typeof articleStatuses)[number]
export const articleStatusLabels: Record<ArticleStatus, string> = {
  pending: "در انتظار بررسی",
  published: "منتشر شده",
  rejected: "رد شده",
}

/* ------------------------------------------------------------------ Files */
export const mediaKinds = ["image", "pdf"] as const
export type MediaKind = (typeof mediaKinds)[number]
