import { X } from "lucide-react"
import { type ReactNode, useEffect, useRef } from "react"

type ModalProps = Readonly<{
  open: boolean
  onClose: () => void
  title: string
  closeLabel: string
  children: ReactNode
}>

/** Native <dialog> panel in the bubble shape; Esc and backdrop close it. */
export function Modal({ open, onClose, title, closeLabel, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      onKeyDown={() => {}}
      className="m-auto w-[min(560px,calc(100vw-32px))] rounded-bubble border border-line-soft bg-surface p-0 text-ink shadow-up backdrop:bg-navy-2/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-4 border-b border-line-soft px-6 py-4">
        <h3 className="text-[16px]">{title}</h3>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="px-6 py-5">{children}</div>
      <div className="flex justify-end border-t border-line-soft px-6 py-3">
        <button type="button" className="btn-more" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
    </dialog>
  )
}
