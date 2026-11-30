import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist"
import { useCallback, useEffect, useRef, useState } from "react"

import { toFaDigits } from "@/lib/format"

type Status = "loading" | "ready" | "expired" | "error"

const MIN_ZOOM = 0.6
const MAX_ZOOM = 2.4

/**
 * In-page PDF reader for the journal (requirement §4: visitors read, members
 * download). Pages are drawn on a canvas with pdf.js, one at a time, so there
 * is no download or print control and no text layer to copy. This deters
 * casual saving; it is not DRM (a determined visitor can still capture the
 * screen). The PDF arrives through a short-lived signed link.
 *
 * pdf.js loads only in the browser, on first use.
 */
export function PdfReader({ url, title }: Readonly<{ url: string; title: string }>) {
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const doc = useRef<PDFDocumentProxy | null>(null)
  const renderTask = useRef<RenderTask | null>(null)
  const [status, setStatus] = useState<Status>("loading")
  const [pages, setPages] = useState(0)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [rendering, setRendering] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  // Load the document.
  useEffect(() => {
    let cancelled = false
    let destroy: (() => void) | undefined
    setStatus("loading")
    ;(async () => {
      try {
        const pdfjs = await import("pdfjs-dist")
        const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default
        const task = pdfjs.getDocument({ url, disableAutoFetch: true })
        destroy = () => void task.destroy()
        const loaded = await task.promise
        if (cancelled) return
        doc.current = loaded
        setPages(loaded.numPages)
        setPage(1)
        setStatus("ready")
      } catch (error) {
        if (cancelled) return
        const code = (error as { status?: number }).status
        setStatus(code === 410 || code === 403 ? "expired" : "error")
      }
    })()
    return () => {
      cancelled = true
      renderTask.current?.cancel()
      destroy?.()
      doc.current = null
    }
  }, [url])

  // Draw the current page to fit the frame width.
  const draw = useCallback(async () => {
    const pdf = doc.current
    const target = canvas.current
    const box = frame.current
    if (!pdf || !target || !box) return
    setRendering(true)
    try {
      renderTask.current?.cancel()
      const current = await pdf.getPage(page)
      const base = current.getViewport({ scale: 1 })
      const fit = Math.max(280, box.clientWidth - 32) / base.width
      const ratio = window.devicePixelRatio || 1
      const viewport = current.getViewport({ scale: fit * zoom * ratio })
      target.width = Math.floor(viewport.width)
      target.height = Math.floor(viewport.height)
      target.style.width = `${Math.floor(viewport.width / ratio)}px`
      target.style.height = `${Math.floor(viewport.height / ratio)}px`
      const context = target.getContext("2d")
      if (!context) return
      // pdf.js 4 takes canvasContext, pdf.js 5 also takes canvas; pass both.
      const params = { canvasContext: context, canvas: target, viewport } as Parameters<
        typeof current.render
      >[0]
      renderTask.current = current.render(params)
      await renderTask.current.promise
    } catch (error) {
      if ((error as { name?: string }).name !== "RenderingCancelledException") setStatus("error")
    } finally {
      setRendering(false)
    }
  }, [page, zoom])

  useEffect(() => {
    if (status === "ready") void draw()
  }, [status, draw])

  useEffect(() => {
    if (status !== "ready") return
    const onResize = () => void draw()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [status, draw])

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === frame.current)
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const go = (next: number) => setPage((p) => Math.min(Math.max(1, next || p), pages || 1))
  // Arrow keys turn pages anywhere inside the reader (RTL: left = next).
  useEffect(() => {
    const box = frame.current
    if (!box || status !== "ready") return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return
      if (e.key === "ArrowLeft") setPage((p) => Math.min(p + 1, pages))
      if (e.key === "ArrowRight") setPage((p) => Math.max(p - 1, 1))
    }
    box.addEventListener("keydown", onKey)
    return () => box.removeEventListener("keydown", onKey)
  }, [status, pages])

  const zoomBy = (delta: number) =>
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((z + delta) * 10) / 10)))

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void frame.current?.requestFullscreen?.()
  }

  return (
    <section
      ref={frame}
      aria-label={`مطالعهٔ آنلاین: ${title}`}
      className="pdf-reader panel flex flex-col overflow-hidden p-0 data-[fullscreen=true]:rounded-none"
      data-fullscreen={fullscreen}
    >
      {/* Toolbar: in RTL the "next page" button sits on the left. */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-paper px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="icon-btn size-9 cursor-pointer"
            aria-label="صفحهٔ قبل"
            disabled={status !== "ready" || page <= 1}
            onClick={() => go(page - 1)}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
          <label className="flex items-center gap-1.5 text-[13px] text-body">
            <span className="sr-only">شمارهٔ صفحه</span>
            <input
              type="number"
              dir="ltr"
              min={1}
              max={pages || 1}
              value={page}
              disabled={status !== "ready"}
              onChange={(e) => go(Number(e.target.value))}
              className="h-9 w-16 rounded-s border-[1.5px] border-line bg-surface text-center text-[13px] tabular-nums focus-visible:border-accent focus-visible:outline-none"
            />
            <span aria-live="polite">از {toFaDigits(pages || 0)}</span>
          </label>
          <button
            type="button"
            className="icon-btn size-9 cursor-pointer"
            aria-label="صفحهٔ بعد"
            disabled={status !== "ready" || page >= pages}
            onClick={() => go(page + 1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          {rendering ? (
            <Loader2 className="size-4 animate-spin text-faint" aria-label="در حال نمایش" />
          ) : null}
          <button
            type="button"
            className="icon-btn size-9 cursor-pointer"
            aria-label="کوچک‌نمایی"
            disabled={status !== "ready" || zoom <= MIN_ZOOM}
            onClick={() => zoomBy(-0.2)}
          >
            <ZoomOut className="size-4" aria-hidden="true" />
          </button>
          <span className="w-12 text-center text-[12.5px] text-faint tabular-nums">
            {toFaDigits(Math.round(zoom * 100))}٪
          </span>
          <button
            type="button"
            className="icon-btn size-9 cursor-pointer"
            aria-label="بزرگ‌نمایی"
            disabled={status !== "ready" || zoom >= MAX_ZOOM}
            onClick={() => zoomBy(0.2)}
          >
            <ZoomIn className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn size-9 cursor-pointer"
            aria-label={fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}
            disabled={status !== "ready"}
            onClick={toggleFullscreen}
          >
            {fullscreen ? (
              <Minimize2 className="size-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div className="flex min-h-[420px] flex-1 justify-center overflow-auto bg-line-soft p-4 outline-none focus-visible:ring-2 focus-visible:ring-accent/40">
        {status === "loading" ? (
          <p className="flex items-center gap-2 self-center text-body" role="status">
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
            در حال بارگذاری مجله…
          </p>
        ) : null}
        {status === "expired" ? (
          <div className="flex flex-col items-center gap-3 self-center text-center">
            <p className="text-body">زمان پیوند مطالعه به پایان رسیده است.</p>
            <button
              type="button"
              className="btn-more cursor-pointer"
              onClick={() => window.location.reload()}
            >
              <RotateCw className="size-3.5" aria-hidden="true" />
              بارگذاری دوباره
            </button>
          </div>
        ) : null}
        {status === "error" ? (
          <p className="self-center text-body" role="alert">
            نمایش این فایل ممکن نشد. لطفاً بعداً دوباره تلاش کنید.
          </p>
        ) : null}
        {/*
          dir="ltr" is required: a canvas inherits CSS direction, and on our RTL
          page pdf.js would anchor every glyph from the wrong side, pulling
          Persian letters apart. PDF pages carry their own layout.
        */}
        <canvas
          dir="ltr"
          ref={canvas}
          aria-label={`${title}، صفحهٔ ${toFaDigits(page)}`}
          role="img"
          className={
            status === "ready" ? "h-auto max-w-none bg-white shadow-card select-none" : "hidden"
          }
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>
    </section>
  )
}
