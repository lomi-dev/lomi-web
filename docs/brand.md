# Website brand system

The website follows Lomi Brand Guidelines 4.0 (`../brandbook`) for the logo, type
families, accent colours and voice. It deliberately departs from the book in its
palette: the page is true black with neutral greys, and the accents are small. Where
this page and the book differ, this page wins for the website.

## Ground rules

- **Black is the page.** Greys are neutral, without a blue tint. There is no light
  page.
- **Colour marks what is live.** Violet and lime appear on a cursor, a status, a
  selection, an added line, a working pane's top edge or focus. They never fill a
  surface, a card or a button at rest.
- **Hairlines, not shadows.** Surfaces are separated by 1 px lines. The only glow is
  `--faint-light` and the light behind the hero window, both barely visible.
- **Real product UI is the image.** No robots, brains, sparkles, purple-blue
  gradients or hacker green. Panes side by side are the illustration style.
- **Motion only when work happens.** Signal pulse 1600 ms; pane slide 8 px at
  180 ms `cubic-bezier(.2,.8,.2,1)`; state change 120 ms ease-out; nothing
  bounces. Respect `prefers-reduced-motion`.
- **Write Lomi with a capital L** in sentences and titles. The lowercase
  wordmark is artwork, not a spelling. URLs, package names (`lomi-bin`) and
  commands stay lowercase.

## Tokens (`src/styles/global.css`)

| Role | Token | Value |
|---|---|---|
| Page ground | `--color-chalk` | `#000000` |
| Pane | `.pane` | `#050505` |
| Surface / card | `--color-paper` | `#0C0C0C` |
| Raised surface | `--color-night-850` / `--color-night-800` | `#161616` / `#1E1E1E` |
| Line | `--line` / `--line-strong` | `#1E1E1E` / `#2B2B2B` |
| Text | `--color-ink` | `#F5F5F5` |
| Muted text | `--color-text-secondary` | `#8F8F8F` |
| Primary action | `--color-ink`, `--color-lime` on hover | `#F5F5F5`, `#B9F500` |
| Text on the primary action | `--on-accent` | `#0A0A0A` |
| Accent, focus ring | `--color-violet-300` / `--color-focus` | `#AE8DFF` |
| Semantic | `--color-success` / `-warning` / `-danger` | `#3DD68C` / `#FFB224` / `#FF5C5C` |

The CMS theme overrides ink, page ground, surface, line and muted text.
Greys between ink and muted are `--color-text-strong`, `-body` and `-soft`. They are
mixed from those two, so they follow the theme; do not write them as hex values.
Body text keeps 4.5:1 or more.

Radii: `--button-radius` 9 (buttons), `--radius-sm` 6, `--radius-md` 10, `--radius-lg` 16
(cards, panels), `--radius-xl` 24. Spacing snaps to 8 (4 for fine detail).

## Type

- **Mona Sans** (`--font-sans`) for words. Headlines are calm, set in `global.css`:
  `h1` and `h2` weight 500 at normal width, tight tracking. Size carries the hierarchy, not
  boldness. This deliberately departs from the brand book's expanded, heavy
  headlines. Body is normal width, 400, 16 to 18 px, line-height 1.5 to 1.6,
  45 to 75 characters a line. Its `0` is wide, so `max-width: 53ch` is about 75 characters.
  Until the font loads, `Mona Fallback` in `global.css` holds the same line breaks.
- Dates are American everywhere: `Oct 18, 2026`. Prose uses typographic apostrophes (`’`).
- The homepage is loud twice: its first and last headline use `--display-size`. The
  sections between them stay at the normal `h2` size, so those two carry the page.
- **Geist Mono** (`--font-mono`) for what the machine says: labels, metadata,
  commands, versions. Never paragraphs in mono. Small labels are sans,
  13 to 14 px, sentence case.
- Sentence case for headlines and buttons. Tabular figures for numbers.

## Components (global classes)

- `.button` + `.button-primary` (white, lime on hover) or `.button-secondary`
  (outlined). `.button-compact` is 44 px tall. Buttons lift 1 px on
  hover and press to `scale(.98)`.
- `.sig` the squircle Signal; `.sig-live` makes it pulse.
- `.mosaic` one hairline frame with `.pane` tiles separated by 1 px lines.
- `.text-link` an inline link whose underline draws on hover.
- `.shell` the content width; `.section` the vertical rhythm (72 to 116 px).
- `--columns` with `--column-gap` are the homepage's two columns. Section descriptions,
  release notes, answers, every signup form, the footer links and the Remote panel's
  seam share one line.
  Sections that belong together sit half a gap apart; the closing headline gets more.

Cards: `background: #050505`, `border: 1px solid var(--line)`, `border-radius: 14px`. A linked card lifts 2 px on hover and its
border steps to `--line-strong`; a picture inside zooms to 1.02.

## Logo

`src/assets/lomi-wordmark.svg` and `src/assets/lomi-symbol.svg` are the
brand-book outlines: letters in `currentColor`, the Signal in lime. Do not
redraw, recolour the Signal, outline, add effects, or retype the logo in a
font. Keep clear space of one Signal around it; the wordmark is at least 72 px
wide, below that use the symbol. The Aurora app icon (`public/icons/lomi-app-icon.webp`)
is used where it shows large. The favicon is the Violet variant cropped tight for tab
sizes: `public/favicon.svg`, plus `favicon.ico` (16/32/48), `favicon-32.png` and a
full-bleed `apple-touch-icon.png` (180 px).
