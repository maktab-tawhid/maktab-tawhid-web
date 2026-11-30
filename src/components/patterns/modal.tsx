import type { ReactNode } from "react"

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type ModalProps = Readonly<{
  open: boolean
  onClose: () => void
  title: string
  closeLabel: string
  children: ReactNode
  /** Replaces the default footer (a single close button), e.g. with form actions. */
  footer?: ReactNode
  /** Wider panel for long forms (dashboard editors). */
  wide?: boolean
}>

/**
 * Controlled modal in the bubble shape; Esc and backdrop close it.
 * Built on Base UI Dialog (not native <dialog>) so selects, menus and tooltips
 * opened inside it can float above it.
 */
export function Modal({ open, onClose, title, closeLabel, children, footer, wide }: ModalProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        closeLabel={closeLabel}
        className={wide ? "w-[min(780px,calc(100vw-32px))]" : "w-[min(560px,calc(100vw-32px))]"}
      >
        <DialogHeader>
          <DialogTitle className="text-[16px]">{title}</DialogTitle>
        </DialogHeader>
        <DialogBody>{children}</DialogBody>
        <DialogFooter>
          {footer ?? (
            <button type="button" className="btn-more cursor-pointer" onClick={onClose}>
              {closeLabel}
            </button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
