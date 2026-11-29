import { cn } from "@/lib/utils"
import { site } from "@/modules/content"

type LogoProps = Readonly<{ inverse?: boolean; withText?: boolean; className?: string }>

/**
 * Official logo (/public/images/logo.PNG) plus the old header's text lockup:
 * "مکتب توحید" and the tagline "پایگاه استنادی و نشر آثار علمی".
 * The PNG has wide white margins, so the artwork is cropped with a fixed window
 * (artwork bounds in the 2073×1743 file: x 567–1508, y 468–1175).
 */
export function Logo({ inverse = false, withText = true, className }: LogoProps) {
  return (
    <a href="/" className={cn("logo shrink-0", className)} aria-label={`${site.name} — صفحه اصلی`}>
      <span
        className={cn(
          "relative block h-[44px] w-[59px] overflow-hidden rounded-[6px]",
          inverse && "bg-white",
        )}
      >
        <img
          src={site.logo}
          alt=""
          width={129}
          height={108}
          className="absolute top-[-29px] left-[-35px] h-[108.5px] w-[129px] max-w-none"
        />
      </span>
      {withText ? (
        <span className="logo-type max-md:hidden">
          <span className={cn("text-[16px] font-bold", inverse ? "text-white" : "text-ink")}>
            {site.name}
          </span>
          <span
            className={cn("text-[11px] font-medium", inverse ? "text-[#98a1ad]" : "text-faint")}
          >
            {site.tagline}
          </span>
        </span>
      ) : null}
    </a>
  )
}
