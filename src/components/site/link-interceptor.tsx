import { useRouter } from "@tanstack/react-router"
import { useEffect } from "react"

/**
 * Turns clicks on plain internal <a href="/..."> links into client-side
 * navigations, so moving between pages and dashboard tabs never reloads the
 * document (a full reload re-applies styles and fonts, which shows as a flicker).
 * Links that should behave natively are left alone: other origins, new tabs,
 * downloads, hash-only links, API routes and files.
 */
export function LinkInterceptor() {
  const router = useRouter()

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

      const anchor = (event.target as Element | null)?.closest?.("a")
      if (!anchor?.hasAttribute("href")) return
      if (anchor.target && anchor.target !== "_self") return
      if (anchor.hasAttribute("download") || anchor.dataset.reload !== undefined) return

      const raw = anchor.getAttribute("href") ?? ""
      if (!raw.startsWith("/") || raw.startsWith("//")) return

      const url = new URL(raw, window.location.href)
      if (url.origin !== window.location.origin) return
      if (url.pathname.startsWith("/api/") || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search &&
        url.hash
      )
        return

      event.preventDefault()
      void router.navigate({ href: url.pathname + url.search + url.hash })
    }

    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  }, [router])

  return null
}
