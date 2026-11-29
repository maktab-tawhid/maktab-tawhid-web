# Maktab Tawhid design system

The layout, spacing, shapes, shadows, motion and component anatomy reproduce the
**3danet.net (Sedanet)** system, measured from its live CSS on 17 Nov 2026.
Only the **palette** (Maktab brand) and **typefaces** (Kalameh + Reyhan) differ.

- Tokens and component classes: `src/styles.css` (Tailwind v4, CSS-first)
- React primitives: `src/components/ui/*`
- Page patterns: `src/components/patterns/*`
- Site shell: `src/components/site/*`, nav data in `src/config/site.ts`

Illustrations and SVG artwork are original; only measurements and structure follow 3danet.

## 1. Tokens: 3danet → Maktab

| Role                                 | 3danet                          | Maktab                                           | CSS var / Tailwind                   |
| ------------------------------------ | ------------------------------- | ------------------------------------------------ | ------------------------------------ |
| Page background                      | `#f6f7f9`                       | `#F6F8FA`                                        | `--paper` / `bg-paper`               |
| Card / header surface                | `#fff`                          | `#FFFFFF`                                        | `--surface` / `bg-surface`           |
| Border                               | `#e7e9ee`                       | `#DDE3E8`                                        | `--line` / `border-line`             |
| Soft border, row divider             | `#eef0f4`                       | `#EBEFF2`                                        | `--line-soft`                        |
| Headings                             | `#182c41`                       | `#17212B`                                        | `--ink` / `text-ink`                 |
| Running text                         | `#43515f`                       | `#3A4651`                                        | `--body-c` / `text-body`             |
| Metadata                             | `#67707b`                       | `#66717B`                                        | `--faint` / `text-faint`             |
| Accent (actions)                     | `#e0253c`                       | `#1476BB`                                        | `--accent`, `--accent-btn`           |
| Accent text / hover                  | `#c11e33`                       | `#115F97`                                        | `--accent-ink`, `--accent-btn-hover` |
| Accent soft                          | `#fdecee`                       | `#DDEEF9`                                        | `--accent-soft`                      |
| Nav underline, footer link underline | `#dfa63e`                       | `#D6A84B`                                        | `--gold`                             |
| Page hero gradient                   | `#1e3854 → #101c2b`             | `#1B4C73 → #0C2740`                              | `--navy-1`, `--navy-2`               |
| Footer                               | `#0d1622 → #131f2e`             | `#081B2E → #0C2740`                              | `--foot-sky`, `--foot-bg`            |
| Tints                                | navy / rose / sand              | `#EAF3FA` / `#DDEEF9` / `#FBF8F1`                | `bg-tint-blue/sky/sand`              |
| Tile tones                           | lapis, turquoise, saffron, anar | lapis tuned to brand blue, saffron to brand gold | `.tone-*`                            |

Dark mode redefines the same variables under `.dark`.

## 2. Typography

| Role                                 | 3danet  | Maktab                                                                    |
| ------------------------------------ | ------- | ------------------------------------------------------------------------- |
| Everything (UI, headings, body)      | Shabnam | **Kalameh** (`font-sans`): 400, 500, 600, 700; Persian-digit (FaNum) cuts |
| Calligraphic watermark, ranks, verse | Gulzar  | **Reyhan** (`font-calligraphy`)                                           |

Base: `15px / 2.0`. Measured scale (Tailwind `text-*`):

| Token          | px / lh    | Use                                   |
| -------------- | ---------- | ------------------------------------- |
| `text-micro`   | 11 / 1.8   | counts, scholar field                 |
| `text-tag`     | 12.5 / 1.8 | chips, topics, kicker, meta           |
| `text-meta`    | 13 / 1.9   | more-button, tabs, card meta          |
| `text-ui`      | 14 / 2     | nav                                   |
| `text-card`    | 14.5 / 1.9 | card titles                           |
| `text-base`    | 15 / 2     | body                                  |
| `text-title`   | 17 / 1.8   | tile and featured-video titles        |
| `text-feature` | 23 / 1.75  | feature-card title                    |
| `text-section` | 24 / 1.9   | section headings                      |
| `text-display` | 35 / 1.75  | home hero title (26 tablet, 22 phone) |
| `text-hero`    | 40 / 1.5   | page hero H1 (30 phone)               |

Reading body (`.prose-read`) is set to 17px / 2.25 in a 780px column. It is larger than 3danet's 14.5px, following the audit.

## 3. Layout & spacing

- Container `container-site`: max 1200px, 24px gutters (16px under 640px).
- Section gap `section-gap`: 76px (56px on phones). Accent band: `margin-top 84px; padding 64px 0 72px`.
- Header: 66px tall, 26px gap between logo, nav and actions.
- Home hero: 40px padding, 38px below the topic chips, grid `1fr 1.08fr` with a 48px gap.
- Page hero: padding `54px 0 66px`, grid `1fr 1.04fr` with a 46px gap.
- Grids: bento 3 columns (feature spans 2×2), archive 3 → 2 → 1, tiles 4 → 2 → 1. All grids use a 20px gap.
- Breakpoints: 960px (tablet) and 640px (phone).

## 4. Shape, depth, motion

| Token                               | Value                                    | Used on                                 |
| ----------------------------------- | ---------------------------------------- | --------------------------------------- |
| `--r-s` / `rounded-s`               | 12px                                     | search field, list rows                 |
| `--r` / `rounded-card`              | 18px                                     | cards                                   |
| `--r-media` / `rounded-media`       | 22px                                     | media                                   |
| `--bubble` / `rounded-bubble`       | `22 22 22 6`                             | hero image, feature card, tiles, panels |
| `--bubble-s` / `rounded-bubble-s`   | `12 12 12 4`                             | icon buttons, footer social             |
| `--bubble-xs` / `rounded-bubble-xs` | `10 10 10 4`                             | nav links                               |
| pill                                | 99px                                     | buttons, chips, tabs                    |
| arch                                | `999 999 12 6`                           | scholar portraits                       |
| tile                                | bubble + `border-start-end-radius: 48px` | feature tiles                           |

- Shadows: `shadow-card` (`0 1px 2px ink/4%, 0 12px 32px ink/7%`) and `shadow-up` (`0 18px 44px ink/13%`) for hover.
- Ease: `cubic-bezier(.16,1,.3,1)` (`ease-site`). Hover lifts: cards −3px, tiles −4px, arches −5px.
- Inner frames: a 1px white/17–22% border inset 6–10px on tiles, arches and feature cards.
- `.reveal`: a scroll-driven fade-up that only runs with `prefers-reduced-motion: no-preference`. Content is visible without JS.

## 5. Components

| 3danet                                                | Maktab class / component                                                      |
| ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| `.top` header                                         | `SiteHeader` (`.site-top`, `.site-nav`, `.icon-btn`, `.read-progress`)        |
| footer night scene                                    | `SiteFooter` + `FooterScene` (Kabul ridgelines, mosque, crescent)             |
| `.sec-head` + `.sec-calli` + `.more`                  | `SectionHeading`                                                              |
| `.hero` slide                                         | `HomeHero` (`.topics`, `.chip`, `.slide-title`, `.btn-cta`, `.hero-art-wrap`) |
| `.pm-hero` archive hero                               | `PageHero`                                                                    |
| `.tk-tools` / `.pa-sort` / `.tk-tabs`                 | `ArchiveTools` (`.search-field`, `.seg`, `.tab`)                              |
| `.tiles`                                              | `FeatureTiles`                                                                |
| `.thinker .arch`                                      | `ArchCard`                                                                    |
| `.b-card` / `.pa-card` / `.b-feature`                 | `PostCard` / `ArchiveCard` / `FeatureCard`                                    |
| `.vid` / `.pop-row`                                   | `RankRow` (`.media-row`, `.rank`)                                             |
| `.band` + `.pop-card`                                 | `.band` section + `.pop-card`                                                 |
| `.support-card` / `.partners`                         | `.panel` / `Card variant="panel"`                                             |
| `.btn-support` / `.slide-cta` / `.more` / `.icon-btn` | `Button` `default` / `cta` / `more` / `icon`                                  |

### 5.1 Interactive primitives (`src/components/ui/`)

Hand-written in shadcn/ui's API shape on `@base-ui/react` (already installed), styled with the tokens above. Floating surfaces share `popup-styles.ts`: `rounded-bubble-s`, `border-line`, `shadow-up`, items highlight in `accent-soft`/`accent-ink`, grow from the trigger (`--transform-origin`). All are RTL-aware through `DirectionProvider`.

| File                | Exports                                                                                                                                                                                                 | Notes                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `input.tsx`         | `Input`, `PasswordInput`, `Textarea`, `Label`, `FieldHint`, `FieldError`                                                                                                                                | `PasswordInput` has the eye toggle (Dari aria-labels, `aria-pressed`) and is always LTR.                                       |
| `select.tsx`        | `SelectField` (one-liner), `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectLabel`, `SelectSeparator`                                                     | Trigger `size` sm/md/lg (36/44/46px), `tone` paper/surface. With `name` it submits via a hidden input, so works in `FormData`. |
| `dropdown-menu.tsx` | `DropdownMenu`, `…Trigger`, `…Content`, `…Item` (`variant="danger"`), `…LinkItem`, `…CheckboxItem`, `…RadioGroup`/`…RadioItem`, `…Label`, `…Separator`, `…Shortcut`, `…Sub`/`…SubTrigger`/`…SubContent` | Reuse an existing button with `render`: `<DropdownMenuTrigger render={<button className="icon-btn" />}>`.                      |
| `dialog.tsx`        | `Dialog`, `…Trigger`, `…Content`, `…Header`, `…Body`, `…Footer`, `…Title`, `…Description`, `…Close`                                                                                                     | `patterns/modal.tsx` is a controlled wrapper over this.                                                                        |
| `popover.tsx`       | `Popover`, `…Trigger`, `…Content`, `…Title`, `…Description`, `…Close`                                                                                                                                   | Non-modal panel, 288px wide.                                                                                                   |
| `tooltip.tsx`       | `Tooltip` (`content` shortcut), `TooltipProvider`, `TooltipRoot`, `TooltipTrigger`, `TooltipContent`                                                                                                    | Navy-2 bubble.                                                                                                                 |
| `tabs.tsx`          | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`                                                                                                                                                        | Same look as `.seg`.                                                                                                           |
| `checkbox.tsx`      | `Checkbox`                                                                                                                                                                                              | Supports `indeterminate`; with `name` submits `"on"`.                                                                          |
| `switch.tsx`        | `Switch`                                                                                                                                                                                                | Thumb moves toward inline-end (left in RTL).                                                                                   |
| `radio-group.tsx`   | `RadioGroup`, `RadioGroupItem`                                                                                                                                                                          | Wrap each item in a `<label>`.                                                                                                 |
| `separator.tsx`     | `Separator`                                                                                                                                                                                             | `line-soft`, horizontal or vertical.                                                                                           |

Prefer these over native `<select>`/`<dialog>`: native ones can't be styled consistently, and a native `<dialog>` sits in the top layer above every portalled popup.

To pull an official shadcn version later, run `pnpm dlx shadcn@latest add <name>` locally (`components.json` is set to `base-nova`, RTL), then restyle it with the tokens above.

## 6. Deliberate differences from 3danet (from the audit)

1. Content is never hidden behind a JS scroll observer.
2. The login button is always rendered, so the header doesn't shift (it collapses to an icon on phones).
3. Feature tiles become compact rows on phones instead of four 430px blocks.
4. Section watermark words are `aria-hidden` siblings, never inside the heading text.
5. Reading text defaults to 17px, right-aligned.
6. The home hero title is the page's real `<h1>`.
