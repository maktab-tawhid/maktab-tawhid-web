/**
 * Shared classes for every floating surface built on Base UI (select, menu,
 * popover). One place so they all share the same radius, shadow and motion.
 * Base UI sets data-starting-style / data-ending-style for enter/exit and
 * --transform-origin so the popup grows from its trigger.
 */
export const floatingSurface =
  "z-50 rounded-bubble-s border border-line bg-surface p-1.5 text-ink shadow-up outline-none origin-[var(--transform-origin)] transition-[opacity,scale] duration-150 ease-site data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0"

/** A row inside a select or menu. */
export const floatingItem =
  "relative flex min-h-9 cursor-default select-none items-center gap-2 rounded-lg px-3 py-1.5 text-[13.5px] text-ink outline-none data-[highlighted]:bg-accent-soft data-[highlighted]:text-accent-ink data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0"

/** Small heading above a group of items. */
export const floatingLabel = "px-3 pt-2 pb-1 text-[11.5px] font-bold text-faint"

export const floatingSeparator = "-mx-1.5 my-1.5 h-px bg-line-soft"
