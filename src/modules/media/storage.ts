import type { MediaKind } from "../content/catalog"

/**
 * Upload rules for files stored on disk under MEDIA_ROOT (Hostinger shared
 * hosting has no object storage). Pure: the type is decided from the file's
 * first bytes, never from its name or the browser-sent Content-Type.
 */

export const mediaLimits: Record<MediaKind, number> = {
  image: 5 * 1024 * 1024,
  pdf: 50 * 1024 * 1024,
}

export const mediaAccept: Record<MediaKind, string> = {
  image: "image/jpeg,image/png,image/webp",
  pdf: "application/pdf",
}

export interface DetectedType {
  kind: MediaKind
  contentType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf"
  extension: "jpg" | "png" | "webp" | "pdf"
}

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((b, i) => bytes[offset + i] === b)

/** Identify JPEG, PNG, WebP and PDF by magic number; anything else is refused. */
export function detectFileType(bytes: Uint8Array): DetectedType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff]))
    return { kind: "image", contentType: "image/jpeg", extension: "jpg" }
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { kind: "image", contentType: "image/png", extension: "png" }
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8))
    return { kind: "image", contentType: "image/webp", extension: "webp" }
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]))
    return { kind: "pdf", contentType: "application/pdf", extension: "pdf" }
  return null
}

export const uploadErrorCodes = [
  "UNAUTHORIZED",
  "NO_FILE",
  "WRONG_KIND",
  "UNSUPPORTED_TYPE",
  "TOO_LARGE",
  "STORAGE_UNAVAILABLE",
] as const
export type UploadErrorCode = (typeof uploadErrorCodes)[number]

export const uploadErrorMessages: Record<UploadErrorCode, string> = {
  UNAUTHORIZED: "اجازهٔ بارگذاری فایل را ندارید.",
  NO_FILE: "فایلی انتخاب نشده است.",
  WRONG_KIND: "نوع فایل با این بخش سازگار نیست.",
  UNSUPPORTED_TYPE: "فقط تصویر JPG، PNG، WebP یا فایل PDF پذیرفته می‌شود.",
  TOO_LARGE: "حجم فایل بیش از حد مجاز است.",
  STORAGE_UNAVAILABLE: "ذخیره‌سازی فایل در دسترس نیست. با مدیر فنی تماس بگیرید.",
}

export type UploadCheck =
  | { ok: true; type: DetectedType }
  | { ok: false; code: Exclude<UploadErrorCode, "UNAUTHORIZED" | "STORAGE_UNAVAILABLE"> }

/** Validate an upload against the expected kind (cover image vs. PDF). */
export function checkUpload(input: {
  expected: MediaKind
  sizeBytes: number
  head: Uint8Array
}): UploadCheck {
  if (input.sizeBytes <= 0) return { ok: false, code: "NO_FILE" }
  const type = detectFileType(input.head)
  if (!type) return { ok: false, code: "UNSUPPORTED_TYPE" }
  if (type.kind !== input.expected) return { ok: false, code: "WRONG_KIND" }
  if (input.sizeBytes > mediaLimits[type.kind]) return { ok: false, code: "TOO_LARGE" }
  return { ok: true, type }
}

/** Storage key relative to MEDIA_ROOT: yyyy/mm/<id>.<ext>. No user input involved. */
export function storageKeyFor(id: string, extension: DetectedType["extension"], now = new Date()) {
  const month = String(now.getUTCMonth() + 1).padStart(2, "0")
  return `${now.getUTCFullYear()}/${month}/${id}.${extension}`
}

/** Keep the visible name for Content-Disposition, minus path parts and control characters. */
export function safeDownloadName(name: string, fallback: string): string {
  const base = name.split(/[\\/]/).pop() ?? ""
  // Drop control characters (U+0000–U+001F, U+007F) and quotes; no regex, so no lint exception.
  const cleaned = Array.from(base)
    .filter((ch) => {
      const code = ch.charCodeAt(0)
      return code > 0x1f && code !== 0x7f && ch !== '"'
    })
    .join("")
    .trim()
    .slice(0, 180)
  return cleaned || fallback
}

/** Public URL of a stored file (served by src/routes/api.files.$id.ts). */
export function fileUrl(id: string, download = false): string {
  return `/api/files/${id}${download ? "?download=1" : ""}`
}

/** Image to show: uploaded file first, then a link carried over from the old site. */
export function imageSrc(fileId: string | null, legacyUrl: string | null): string | null {
  return fileId ? fileUrl(fileId) : legacyUrl
}

export type ByteRange = { start: number; end: number }

/**
 * One `Range: bytes=…` request (what PDF readers send to load page by page).
 * Returns null when absent or not a single byte range (serve the whole file),
 * or "unsatisfiable" when it lies outside the file (HTTP 416).
 */
export function parseRange(
  header: string | null,
  size: number,
): ByteRange | "unsatisfiable" | null {
  if (!header) return null
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!match) return null
  const [, from = "", to = ""] = match
  if (from === "" && to === "") return null
  let start: number
  let end: number
  if (from === "") {
    // Suffix range: the last N bytes.
    const length = Number(to)
    if (length === 0) return "unsatisfiable"
    start = Math.max(0, size - length)
    end = size - 1
  } else {
    start = Number(from)
    end = to === "" ? size - 1 : Math.min(Number(to), size - 1)
  }
  if (start >= size || start > end) return "unsatisfiable"
  return { start, end }
}
