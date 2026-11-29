import { type Article, articles, citationFor } from "@/modules/content"

import { Modal } from "./modal"

/** APA + Chicago citation dialog, strings identical to the old site. */
export function CitationModal({
  article,
  onClose,
  short = false,
}: Readonly<{
  article: Pick<Article, "author" | "title" | "date"> | null
  onClose: () => void
  /** Use the shorter labels the old article detail page used. */
  short?: boolean
}>) {
  const c = article ? citationFor(article) : null
  const t = articles.citation
  return (
    <Modal open={!!article} onClose={onClose} title={t.title} closeLabel={t.close}>
      {c ? (
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-meta font-bold">{short ? t.apaLabelShort : t.apaLabel}</p>
            <p className="mt-1.5 rounded-s bg-paper p-3 text-[13.5px] leading-[2] text-body select-all">
              {c.apa}
            </p>
          </div>
          <div>
            <p className="text-meta font-bold">{short ? t.chicagoLabelShort : t.chicagoLabel}</p>
            <p className="mt-1.5 rounded-s bg-paper p-3 text-[13.5px] leading-[2] text-body select-all">
              {c.chicago}
            </p>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
