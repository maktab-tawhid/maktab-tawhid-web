import type {
  HTMLAttributes,
  InputHTMLAttributes,
  LabelHTMLAttributes,
  TextareaHTMLAttributes,
} from "react"

import { cn } from "@/lib/utils"

/** Filled fields as on 3danet's contact form: paper fill, 12px radius, accent focus ring. */
const fieldBase =
  "w-full rounded-s border-[1.5px] border-line bg-paper px-3.5 text-[13.5px] text-ink transition-[border-color,box-shadow] duration-200 placeholder:text-faint/75 focus-visible:border-accent focus-visible:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--accent)_14%,transparent)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger"

function Input({ className, type = "text", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cn(fieldBase, "h-[46px]", className)} {...props} />
}

function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(fieldBase, "min-h-32 resize-y py-2.5 leading-[1.9]", className)}
      {...props}
    />
  )
}

function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  // biome-ignore lint/a11y/noLabelWithoutControl: htmlFor is passed through props
  return <label className={cn("text-meta font-bold text-ink", className)} {...props} />
}

function FieldHint({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-[12px] text-faint", className)} {...props} />
}

function FieldError({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p role="alert" className={cn("text-[12px] text-danger", className)} {...props} />
}

export { FieldError, FieldHint, Input, Label, Textarea }
