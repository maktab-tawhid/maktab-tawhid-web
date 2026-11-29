# Content migration from maktabtawhid.org

Captured 17 Nov 2026 by crawling every link, tab, filter, modal and form on the old site.
All copy lives in `src/modules/content/content.ts`. It is verbatim, in the old order, and the old URLs are kept.

## Page map

| Old URL         | New route              | Sections preserved                                                                                                                                                                                                                                             |
| --------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`             | `src/routes/index.tsx` | Hero (1 slide, 2 CTAs, image) · live clock + Solar Hijri + Lunar Hijri · Academic path (2 paragraphs, 2 points, image) · Weekly journal (4 issues) · Library (3 books) · Research articles (3) · Prayer times (5) · Researcher registration CTA · Contact form |
| `/savanih`      | `savanih.tsx`          | Breadcrumb, title, board list (3), switchable profile: bio, education timeline, duties                                                                                                                                                                         |
| `/mahdaviat`    | `mahdaviat.tsx`        | Latest issue #24 (3 highlights, PDF + references buttons) · archive with filters all / kalam / entezar (3 issues)                                                                                                                                              |
| `/library`      | `library.tsx`          | Featured book · search · filters all / kalam / falsafe / tarikh · 4 books · summary dialog                                                                                                                                                                     |
| `/articles`     | `articles.index.tsx`   | Featured research (abstract, keywords) · search · department filters · 3 articles · citation dialog (APA / Chicago)                                                                                                                                            |
| `/articles/1–3` | `articles.$id.tsx`     | Breadcrumb, meta (author, date, views), abstract, body, 1 comment, comment form, author box, PDF, citation                                                                                                                                                     |
| `/prayer`       | `prayer.tsx`           | The old route returned HTTP 500; it shows the homepage prayer block unchanged                                                                                                                                                                                  |
| `/contact`      | `contact.tsx`          | Form (4 fields), office address + hours, 3 contact channels                                                                                                                                                                                                    |
| `/auth`         | `auth.tsx`             | Standalone (no header/footer, as before): login / register tabs, benefits panel, verse                                                                                                                                                                         |
| shell           | `__root.tsx`           | Header (logo, tagline, 7 links, login), footer (about, quick links, support, email, copyright, legal), chat widget on every page except `/auth`                                                                                                                |

## Items carried over as-is that need an editorial decision

- Library test records: book 1 is titled "…توحیدی1" by author "بورد علمی مکتب11" with summary "این یک تست است", and book 4 is "تست".
- Book covers and PDFs still point at `https://maktabtawhid.org/books/{id}/cover|download`.
- Images are the old site's Unsplash stock URLs.
- Download links that were `#` on the old site are still `#`: journal PDFs, article PDFs, references, forgot password, terms, privacy.
- Article view counts are a snapshot (201 / 103 / 114); the old site increments them.
- Forms (contact, comments, login, register, chat) render but do not submit yet. The auth and contact backends are still to be built.
- `/dashboard` existed behind login on the old site and could not be crawled.
