import { Eye, EyeOff } from "lucide-react"
import {
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type TextareaHTMLAttributes,
  useState,
} from "react"

import { cn } from "@/lib/utils"

/** Filled fields as on 3danet's contact form: paper fill, 12px radius, accent focus ring. */
const fieldBase =
  "w-full rounded-s border-[1.5px] border-line bg-paper px-3.5 text-[13.5px] text-ink transition-[border-color,box-shadow] duration-200 placeholder:text-faint/75 focus-visible:border-accent focus-visible:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--accent)_14%,transparent)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger"

function Input({ className, type = "text", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cn(fieldBase, "h-[46px]", className)} {...props} />
}

/**
 * Password field with an eye button to show/hide the value. Passwords are typed
 * LTR, so the button sits at the visual left (the RTL inline-end) and the field
 * keeps its left padding clear for it.
 */
function PasswordInput({
  className,
  showLabel = "نمایش رمز عبور",
  hideLabel = "پنهان کردن رمز عبور",
  disabled,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  showLabel?: string
  hideLabel?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input
        type={visible ? "text" : "password"}
        dir="ltr"
        disabled={disabled}
        className={cn("pl-11", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        disabled={disabled}
        aria-label={visible ? hideLabel : showLabel}
        aria-pressed={visible}
        className="absolute inset-y-0 left-1 my-auto grid size-9 cursor-pointer place-items-center rounded-lg text-faint transition-colors hover:bg-line-soft hover:text-ink focus-visible:text-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        {visible ? (
          <EyeOff className="size-[18px]" aria-hidden="true" />
        ) : (
          <Eye className="size-[18px]" aria-hidden="true" />
        )}
      </button>
    </div>
  )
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

export { FieldError, FieldHint, Input, Label, PasswordInput, Textarea }
