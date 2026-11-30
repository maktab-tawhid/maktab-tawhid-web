import { useEffect, useRef } from "react"

/**
 * Runs `task` now and then again and again: every `fast` ms while the page is
 * visible, every `slow` ms in a background tab. Only one run is ever in
 * flight, and coming back to the tab polls at once (without starting a second
 * loop). Used as the live chat's fallback while its WebSocket is down.
 */
export function usePolling(
  task: () => Promise<void>,
  { enabled = true, fast, slow }: { enabled?: boolean; fast: number; slow: number },
) {
  const latest = useRef(task)
  latest.current = task

  useEffect(() => {
    if (!enabled) return
    let timer: number | undefined
    let stopped = false
    let inFlight = false

    const run = async () => {
      if (stopped || inFlight) return
      inFlight = true
      window.clearTimeout(timer)
      try {
        await latest.current()
      } catch {
        // A failed round is retried on the next one.
      } finally {
        inFlight = false
        if (!stopped) timer = window.setTimeout(run, document.hidden ? slow : fast)
      }
    }

    void run()
    const onVisible = () => {
      if (!document.hidden) void run()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [enabled, fast, slow])
}
