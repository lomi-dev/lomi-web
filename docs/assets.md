# Asset provenance

## Brand identity

Official assets copied from the user-supplied `../brandbook/assets/logos` package:

- `lomi-wordmark-transparent-tight.svg` → `src/assets/lomi-wordmark.svg`.
- `lomi-favicon.svg` → `public/favicon.svg`.
- `favicon.ico` → `public/favicon.ico`.
- `lomi-favicon-180.png` → `public/apple-touch-icon.png`.

`public/favicon-32.png` is also used. `public/icons/lomi-app-icon.webp` is the desktop
app's own `public/app-icon.png` at 512 px.

The original SVG geometry is unchanged. Its paths inherit `currentColor`.

## Application windows

Every Lomi window is [recorded from the desktop app](hero-scene.md) into
`src/app-window/`, with a local demo project and no user data. The phone screens in
`src/assets/product/mobile-app/` are simulator screenshots of Lomi Mobile with fictional
data (`workspace-home-light.png` is an older one and is not used). The videos in
`src/assets/product/demos/` show an earlier version and are not used.

Terminal, Layers, FileCode, Globe, GitBranch, MessageSquare, Folder and Lock in
`src/components/Icon.tsx` are the icons the app shows for the same things, with
unchanged Lucide geometry and the app's 1.5 px stroke (ISC,
`public/icons/LICENSE-lucide.txt`).

`public/placeholders/lomi-mark.svg` is the fallback for missing media and
`public/placeholders/lomi-poster.svg` the poster for an uploaded video without
one. Both are local SVGs. The numbered PNGs in `src/assets/placeholders/` are
archived.

`src/assets/install/dmg-background.png` is the app's own installer window
background, shown in the Download page's installation steps.

The download system picker uses local Iconify Simple Icons SVGs, with their
original path geometry and the fill changed to Lomi ink:

| Asset | Iconify source |
| --- | --- |
| `public/icons/download-macos.svg` | [`simple-icons:apple`](https://api.iconify.design/simple-icons/apple.svg) |
| `public/icons/download-windows.svg` | [`simple-icons:windows`](https://api.iconify.design/simple-icons/windows.svg) |
| `public/icons/download-linux.svg` | [`simple-icons:linux`](https://api.iconify.design/simple-icons/linux.svg) |

The [Simple Icons collection](https://github.com/iconify/icon-sets/blob/master/json/simple-icons.json)
declares [CC0-1.0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md).
The icons are served with the site; no browser request to Iconify is needed.

`public/social-card.png` is the site's 1200 × 630 social preview image. It shows
the homepage hero, so render it again when the headline changes.

## CLI compatibility marks

The compatibility list uses local Iconify SVGs in `public/cli/`. The fifteen
brand marks were downloaded from Iconify on October 26, 2026 and match the files in
the desktop app. The source SVG geometry is unchanged. Single-color marks use CSS
masks to follow the site's ink color; multicolor marks retain their colors.
There are no runtime requests to Iconify.

The [asset manifest](../public/cli/README.md) records every Iconify identifier,
source URL and license. The SVG Logos and Simple Icons collections are CC0;
the MIT notice for theSVG is included beside the files.

## Archived agent marks

Local SVG marks remain archived in `public/agents/`. The Hermes MIT notice is
distributed in `public/agents/LICENSE-thesvg-MIT.txt`.

## Remote launch page

`src/components/RemotePage.astro` shows the recorded `workspaces` window and the
two-screen scene from `SharedSession.astro`. An uploaded CMS image replaces the
window. See [Remote launch behavior](remote.md).

## Footer social icons

The YouTube, X, LinkedIn and TikTok marks in `src/components/Icon.tsx` use
unchanged geometry from [Tabler Icons on Iconify](https://icon-sets.iconify.design/tabler/):
`tabler:brand-youtube`, `tabler:brand-x`, `tabler:brand-linkedin` and
`tabler:brand-tiktok`. They render as inline SVGs with the collection's 24 × 24
view box and 2 px stroke, inheriting the footer's color. No browser request to
Iconify is needed. The upstream MIT notice is included in
`public/icons/LICENSE-tabler-MIT.txt`.

## Typography

Mona Sans and Geist Mono are served locally from `public/fonts/`. Instrument
Serif is no longer used or installed.

`public/fonts/terminal-symbols/` holds JetBrains Mono, Noto Sans Symbols and Noto
Sans Symbols 2, the app's fallback fonts for terminal symbols, cut with fonttools
(`pyftsubset --unicodes=… --flavor=woff2`) to the characters the recordings use.
Both families are under the SIL Open Font License; the notices are beside the files.
A new symbol in a scene needs a new cut.
