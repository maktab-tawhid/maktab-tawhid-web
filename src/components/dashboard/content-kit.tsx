import { useRouter } from "@tanstack/react-router"
import { FileText, ImageUp, Loader2, Upload, X } from "lucide-react"
import { type ReactNode, useEffect, useId, useRef, useState } from "react"

import { Modal } from "@/components/patterns/modal"
import { FieldHint, Label, Textarea } from "@/components/ui/input"
import { formatFileSize } from "@/lib/format"
import type { MediaKind } from "@/modules/content/catalog"
import {
  type ContentErrorCode,
  type ContentResult,
  contentErrorMessages,
} from "@/modules/content/content-rules"
import {
  fileUrl,
  mediaAccept,
  mediaLimits,
  type UploadErrorCode,
  uploadErrorMessages,
} from "@/modules/media"

/* ----------------------------------------------------------------- Notices */

export type NoticeState = { tone: "ok" | "error"; text: string } | null

/**
 * Runs a dashboard action, turns its result into a notice and reloads the
 * route data. Returns true on success so forms can close.
 */
export function useContentAction() {
  const router = useRouter()
  const [notice, setNotice] = useState<NoticeState>(null)
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<ContentResult>, okText: string): Promise<boolean> {
    setBusy(true)
    setNotice(null)
    try {
      const result = await action()
      if (!result.ok) {
        setNotice({ tone: "error", text: contentErrorMessages[result.code] })
        return false
      }
      setNotice({ tone: "ok", text: okText })
      await router.invalidate()
      return true
    } catch {
      setNotice({ tone: "error", text: "ذخیره نشد. ورودی‌ها را بررسی و دوباره تلاش کنید." })
      return false
    } finally {
      setBusy(false)
    }
  }

  return { notice, setNotice, busy, run }
}

export function errorText(code: ContentErrorCode) {
  return contentErrorMessages[code]
}

/* ------------------------------------------------------------------ Files */

export interface FileValue {
  id: string
  name: string
}

type FileFieldProps = Readonly<{
  label: string
  kind: MediaKind
  value: FileValue | null
  onChange: (value: FileValue | null) => void
  /** Image shown when no new file is chosen (e.g. a cover carried over from the old site). */
  previewUrl?: string | null
  /** Lets the remove button also drop `previewUrl` (the server then clears the old link). */
  onClearPreview?: () => void
  hint?: string
}>

/**
 * Uploads straight to /api/files as soon as a file is picked (with progress),
 * then hands the stored file's id to the form. The record is saved separately.
 */
export function FileField({
  label,
  kind,
  value,
  onChange,
  previewUrl,
  onClearPreview,
  hint,
}: FileFieldProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const request = useRef<XMLHttpRequest | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Closing the form cancels an upload, so it can never land in another record's form.
  useEffect(() => () => request.current?.abort(), [])

  function upload(file: File) {
    setError(null)
    if (file.size > mediaLimits[kind]) {
      setError(`${uploadErrorMessages.TOO_LARGE} (حداکثر ${formatFileSize(mediaLimits[kind])})`)
      return
    }
    const body = new FormData()
    body.set("file", file)
    body.set("kind", kind)
    const xhr = new XMLHttpRequest()
    request.current = xhr
    xhr.open("POST", "/api/files")
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      setProgress(null)
      try {
        const res = JSON.parse(xhr.responseText) as
          | { ok: true; file: { id: string; name: string } }
          | { ok: false; code: UploadErrorCode }
        if (res.ok) onChange({ id: res.file.id, name: res.file.name })
        else setError(uploadErrorMessages[res.code])
      } catch {
        setError(uploadErrorMessages.STORAGE_UNAVAILABLE)
      }
    }
    xhr.onerror = () => {
      setProgress(null)
      setError("ارتباط قطع شد. دوباره تلاش کنید.")
    }
    setProgress(0)
    xhr.send(body)
  }

  const shownImage = kind === "image" ? (value ? fileUrl(value.id) : previewUrl) : null
  const Icon = kind === "image" ? ImageUp : Upload

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex flex-wrap items-center gap-3 rounded-s border-[1.5px] border-dashed border-line bg-paper p-3">
        {shownImage ? (
          <img
            src={shownImage}
            alt=""
            className="h-20 w-16 shrink-0 rounded-[4px_8px_8px_4px] object-cover shadow-card"
          />
        ) : null}
        {kind === "pdf" && value ? (
          <span className="flex min-w-0 items-center gap-2 text-[13px]">
            <FileText className="size-4 shrink-0 text-accent-ink" aria-hidden="true" />
            <a
              href={fileUrl(value.id)}
              target="_blank"
              rel="noopener"
              className="truncate text-accent-ink hover:underline"
            >
              {value.name}
            </a>
          </span>
        ) : null}
        <div className="ms-auto flex items-center gap-2">
          {progress !== null ? (
            <span className="flex items-center gap-1.5 text-[12.5px] text-faint" role="status">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              در حال بارگذاری… {new Intl.NumberFormat("fa-AF").format(progress)}٪
            </span>
          ) : (
            <button
              type="button"
              className="btn-more cursor-pointer py-1"
              onClick={() => input.current?.click()}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {value || shownImage ? "تعویض فایل" : "انتخاب فایل"}
            </button>
          )}
          {(value || (shownImage && onClearPreview)) && progress === null ? (
            <button
              type="button"
              className="icon-btn size-8 cursor-pointer"
              aria-label="برداشتن فایل"
              onClick={() => {
                onChange(null)
                onClearPreview?.()
              }}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <input
          ref={input}
          id={id}
          type="file"
          accept={mediaAccept[kind]}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ""
            if (file) upload(file)
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      ) : (
        <FieldHint>
          {hint ??
            (kind === "image"
              ? `JPG، PNG یا WebP؛ حداکثر ${formatFileSize(mediaLimits.image)}`
              : `PDF؛ حداکثر ${formatFileSize(mediaLimits.pdf)}`)}
        </FieldHint>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ Lines */

/** A list of short strings edited as one item per line. */
export function LinesField({
  label,
  value,
  onChange,
  hint = "هر مورد در یک سطر.",
  rows = 4,
}: Readonly<{
  label: string
  value: string[]
  onChange: (value: string[]) => void
  hint?: string
  rows?: number
}>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        rows={rows}
        className="min-h-0"
        value={value.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
      />
      <FieldHint>{hint}</FieldHint>
    </div>
  )
}

/** Label + control stack used by every content form. */
export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: Readonly<{
  label: string
  htmlFor?: string
  hint?: string
  children: ReactNode
  className?: string
}>) {
  return (
    <div className={className ?? "flex flex-col gap-1.5"}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  )
}

/* ---------------------------------------------------------------- Confirm */

export function ConfirmDelete({
  open,
  title,
  text,
  busy,
  onCancel,
  onConfirm,
}: Readonly<{
  open: boolean
  title: string
  text: string
  busy?: boolean
  onCancel: () => void
  onConfirm: () => void
}>) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      closeLabel="انصراف"
      footer={
        <>
          <button type="button" className="btn-more cursor-pointer" onClick={onCancel}>
            انصراف
          </button>
          <button
            type="button"
            className="btn-solid bg-danger hover:bg-danger/90"
            disabled={busy}
            onClick={onConfirm}
          >
            حذف
          </button>
        </>
      }
    >
      <p className="leading-[2] text-body">{text}</p>
    </Modal>
  )
}

/** Small "published / hidden" pill for admin tables. */
export function VisibilityBadge({ published }: Readonly<{ published: boolean }>) {
  return (
    <span
      className={
        published
          ? "inline-flex rounded-pill bg-ok-soft px-2.5 py-0.5 text-[12px] font-bold text-ok"
          : "inline-flex rounded-pill bg-line-soft px-2.5 py-0.5 text-[12px] font-bold text-faint"
      }
    >
      {published ? "نمایش در سایت" : "پنهان"}
    </span>
  )
}
