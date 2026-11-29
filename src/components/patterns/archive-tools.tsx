import { Clock, Flame, Search } from "lucide-react"

import { toFaDigits } from "@/lib/format"

export type ArchiveTab = Readonly<{ value: string; label: string; count?: number }>

type ArchiveToolsProps = Readonly<{
  searchPlaceholder: string
  query?: string
  onQueryChange?: (value: string) => void
  sort?: "newest" | "popular"
  onSortChange?: (value: "newest" | "popular") => void
  tabs?: readonly ArchiveTab[]
  activeTab?: string
  onTabChange?: (value: string) => void
}>

/**
 * Archive toolbar (3danet .tk-tools + .pa-sort + .tk-tabs):
 * search field · newest/popular segmented toggle · category tabs with counts.
 */
export function ArchiveTools({
  searchPlaceholder,
  query,
  onQueryChange,
  sort = "newest",
  onSortChange,
  tabs,
  activeTab,
  onTabChange,
}: ArchiveToolsProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="tools">
        <label className="search-field">
          <Search className="size-[18px] shrink-0" aria-hidden="true" />
          <span className="sr-only">جستجو</span>
          <input
            type="search"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => onQueryChange?.(e.target.value)}
          />
        </label>
        <fieldset className="seg m-0 min-w-0" aria-label="مرتب‌سازی">
          <button
            type="button"
            aria-pressed={sort === "newest"}
            onClick={() => onSortChange?.("newest")}
          >
            <Clock className="size-3.5" aria-hidden="true" />
            تازه‌ترین
          </button>
          <button
            type="button"
            aria-pressed={sort === "popular"}
            onClick={() => onSortChange?.("popular")}
          >
            <Flame className="size-3.5" aria-hidden="true" />
            پربازدیدترین
          </button>
        </fieldset>
      </div>
      {tabs?.length ? (
        <fieldset className="m-0 min-w-0 border-0 p-0 tabs" aria-label="دسته‌بندی">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              className="tab"
              aria-pressed={activeTab === t.value}
              onClick={() => onTabChange?.(t.value)}
            >
              {t.label}
              {t.count !== undefined ? <b>{toFaDigits(t.count)}</b> : null}
            </button>
          ))}
        </fieldset>
      ) : null}
    </div>
  )
}
