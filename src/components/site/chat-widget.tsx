import { MessageCircle, Send, X } from "lucide-react"
import { type FormEvent, useEffect, useRef, useState } from "react"

import { chat } from "@/modules/content"

type Message = { from: "bot" | "user"; text: string }

/** Floating question box, same copy and canned reply as the old site. */
export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const [messages, setMessages] = useState<Message[]>([{ from: "bot", text: chat.welcome }])
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (messages.length) listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages])

  function send(e: FormEvent) {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    setMessages((m) => [...m, { from: "user", text: value }])
    setText("")
    window.setTimeout(() => setMessages((m) => [...m, { from: "bot", text: chat.reply }]), 1200)
  }

  return (
    <div className="fixed right-[max(24px,env(safe-area-inset-right))] bottom-[max(24px,env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3">
      {open ? (
        <div
          className="panel flex w-[min(340px,calc(100vw-48px))] flex-col p-0"
          role="dialog"
          aria-label={chat.title}
        >
          <div className="bg-linear-155 from-navy-1 to-navy-2 px-5 py-4 text-white">
            <h4 className="text-[14.5px]">{chat.title}</h4>
            <p className="text-[12px] text-white/70">{chat.subtitle}</p>
          </div>
          <div
            ref={listRef}
            className="flex max-h-72 min-h-40 flex-col gap-2 overflow-y-auto bg-paper p-4 text-[13px] leading-[1.9]"
          >
            {messages.map((m, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: append-only list
                key={i}
                className={
                  m.from === "user"
                    ? "max-w-[85%] self-end rounded-bubble-s bg-accent-btn p-3 text-white"
                    : "max-w-[85%] self-start rounded-bubble-s border border-line bg-surface p-3 text-body"
                }
              >
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-line-soft p-3">
            <label className="sr-only" htmlFor="chat-input">
              {chat.placeholder}
            </label>
            <input
              id="chat-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={chat.placeholder}
              className="h-10 min-w-0 flex-1 rounded-s border-[1.5px] border-line bg-paper px-3 text-[13px] focus:border-accent focus:outline-none"
            />
            <button type="submit" className="btn-solid h-10 px-4">
              <Send className="size-3.5" aria-hidden="true" />
              {chat.send}
            </button>
          </form>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={chat.title}
        className="grid size-14 cursor-pointer place-items-center rounded-full bg-navy-2 text-white shadow-up transition-colors hover:bg-accent-btn"
      >
        {open ? (
          <X className="size-5" aria-hidden="true" />
        ) : (
          <MessageCircle className="size-5" aria-hidden="true" />
        )}
      </button>
    </div>
  )
}
