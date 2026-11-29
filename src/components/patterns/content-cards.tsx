import { ArrowLeft } from "lucide-react"

import { cn } from "@/lib/utils"

import type { Tone } from "./feature-tiles"

type CardBase = Readonly<{
  href: string
  title: string
  category?: string
  excerpt?: string
  meta?: string
  image?: string
  imageAlt?: string
}>

/** Elevated content card with 16:8 thumbnail (3danet .b-card). */
export function PostCard({ href, title, category, excerpt, meta, image, imageAlt = "" }: CardBase) {
  return (
    <a href={href} className="b-card">
      {image ? (
        <span className="card-thumb aspect-[16/8]">
          <img src={image} alt={imageAlt} loading="lazy" />
        </span>
      ) : null}
      <div className="card-body">
        {category ? <span className="card-cat">{category}</span> : null}
        <h3 className="card-title">{title}</h3>
        {excerpt ? <p className="card-lead">{excerpt}</p> : null}
        <div className="mt-auto flex items-end justify-between">
          {meta ? <span className="card-meta">{meta}</span> : <span />}
          <ArrowLeft className="card-arrow size-4" aria-hidden="true" />
        </div>
      </div>
    </a>
  )
}

/** Flat outline card for archive grids (3danet .pa-card). */
export function ArchiveCard({
  href,
  title,
  category,
  excerpt,
  meta,
  image,
  imageAlt = "",
}: CardBase) {
  return (
    <a href={href} className="pa-card">
      {image ? (
        <span className="card-thumb aspect-[16/9]">
          <img src={image} alt={imageAlt} loading="lazy" />
        </span>
      ) : null}
      <div className="card-body">
        {category ? <span className="card-cat">{category}</span> : null}
        <h3 className="card-title line-clamp-2">{title}</h3>
        {excerpt ? <p className="card-lead">{excerpt}</p> : null}
        {meta ? <span className="card-meta mt-auto pt-2">{meta}</span> : null}
      </div>
    </a>
  )
}

/** Large image card with scrim and white text, spans 2×2 in a bento grid (3danet .b-feature). */
export function FeatureCard({
  href,
  title,
  category,
  excerpt,
  meta,
  image,
  imageAlt = "",
  word,
}: CardBase & Readonly<{ word?: string }>) {
  return (
    <a href={href} className="b-feature">
      {image ? <img src={image} alt={imageAlt} loading="lazy" /> : null}
      {word ? (
        <span className="b-feature-word" aria-hidden="true">
          {word}
        </span>
      ) : null}
      <div className="b-feature-body">
        {category ? <span className="chip-glass">{category}</span> : null}
        <h3>{title}</h3>
        {excerpt ? <p>{excerpt}</p> : null}
        {meta ? <span className="mt-3 block text-[12.5px] text-white/80">{meta}</span> : null}
      </div>
    </a>
  )
}

/** Arch-topped portrait for scholars (3danet .thinker/.arch). */
export function ArchCard({
  href,
  name,
  field,
  image,
  tone = "lapis",
}: Readonly<{ href: string; name: string; field?: string; image?: string; tone?: Tone }>) {
  const initial = name.replace(/^(استاد|دکتر|شیخ|مولوی|سید)\s+/, "").charAt(0)
  return (
    <a href={href} className={cn("arch-card", `tone-${tone}`)}>
      <span className="arch">
        {image ? (
          <img src={image} alt="" loading="lazy" />
        ) : (
          <span className="arch-init">{initial}</span>
        )}
      </span>
      <span className="arch-name">{name}</span>
      {field ? <span className="arch-field">{field}</span> : null}
    </a>
  )
}

/** Numbered list row with thumbnail (3danet .vid / .pop-row). Rank uses the calligraphic face. */
export function RankRow({
  href,
  rank,
  title,
  meta,
  image,
}: Readonly<{ href: string; rank?: string; title: string; meta?: string; image?: string }>) {
  return (
    <a href={href} className="media-row">
      {rank ? (
        <span className="rank" aria-hidden="true">
          {rank}
        </span>
      ) : null}
      {image ? (
        <span className="card-thumb aspect-[16/10] w-[72px] shrink-0 rounded-[11px_11px_11px_4px]">
          <img src={image} alt="" loading="lazy" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-bold leading-[1.8]">{title}</span>
        {meta ? <span className="block text-[11.5px] text-faint">{meta}</span> : null}
      </span>
    </a>
  )
}
