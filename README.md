# lomi web

Launch landing page for Lomi, a terminal ADE for coding agents.
English copy follows the existing website and is a starting point for editing.

## Preview the website

```sh
bun install --frozen-lockfile
bun run dev
```

Open <http://localhost:4321>. Without `CMS_URL`, the site uses
[`content/landing.json`](content/landing.json), extended with shared editor and
subpage defaults. A running database or CMS is not
required to work on the layout.

The site is black with neutral greys and hairlines. Violet and lime mark only what
is live, see [the brand system](docs/brand.md). The homepage shows, in order:

- A [hero](docs/hero-scene.md): the headline above one Lomi window with two scripted
  agent sessions and the changes they make.
- A [feature gallery](docs/feature-gallery.md): one live HTML drawing of the app
  that re-tiles per feature, with the real recordings in a dialog.
- The [15 supported coding CLIs](docs/cli-compatibility.md).
- A Lomi Remote introduction with one session on two screens, then a section on
  what stays on your computer.
- News and updates (the latest three releases until the first Devlog episode is
  published), the FAQ, and the [newsletter](docs/newsletter.md).

The gallery, CLI list, Remote introduction and local-data section show and hide
with **Features** in the CMS layout.

Other routes: `/download/`, [`/remote/`](docs/remote.md),
[`/mobile-app/`](docs/mobile-app.md), [`/devlog/`](docs/devlog.md), guides and
comparisons, and the legal pages `/privacy/`, `/terms/`, `/security/` and
[`/cookies/`](docs/cookies.md).

The header is a black bar with a Product menu. The footer draws the wordmark from
small Signals that brighten around the pointer. Footer social profiles, labels and
icons are configured in Payload under **Website → Footer → Socials**.

The retired roadmap, workflow and download section content remains in Payload for
compatibility and does not render on the landing page. Navigation omits links to
retired sections and sends old download anchors to the download page. See [retired roadmap compatibility](docs/roadmap.md).

The [design analysis](docs/design-analysis.md) documents the reference sites and
decisions behind the earlier direction.

## Edit with Payload CMS

[`cms/`](cms/README.md) is a real, separate Payload 3 / Next.js application with
an admin panel, SQLite database, draft versions, and published content API. It
has its own dependencies and lockfile so Astro keeps its existing static build.

```sh
cd cms
bun install --frozen-lockfile
cp .env.example .env
# Set PAYLOAD_SECRET in .env to a long random value (openssl rand -hex 32).
bun run seed
bun run dev
```

Open <http://localhost:3001/admin>, create your administrator account, and edit
**Website**. The first seed publishes the checked-in content; later
seed commands preserve both published edits and drafts. No default account is
created. All CMS accounts are administrators; create the first account locally
before exposing the CMS publicly.

From the repository root, connect Astro to published CMS content:

```sh
CMS_URL=http://localhost:3001 bun run dev
# Or build the deployable static site:
CMS_URL=http://localhost:3001 SITE_URL=https://lomi.dev bun run build
bun run preview --port 4322
```

Set `CMS_URL` in `.env.local` to keep the connection enabled. The CMS URL is a
server-side content-fetch setting. Uploaded files are served by the CMS to
visitors, so its public media URLs must remain accessible. HTTP is allowed
only for localhost; a hosted CMS requires HTTPS.

Publishing in Payload requires rebuilding and redeploying Astro to update the
live page. Configure the CMS's optional durable rebuild queue to request this
automatically in Coolify; without it, redeploy the website manually. Configured
CMS failures, incomplete content, or drafts fail the build instead of silently
deploying stale copy. There is no authenticated draft preview.

Local SQLite hosting requires one CMS instance, a persistent writable database
and a persistent media directory configured with `MEDIA_UPLOAD_DIR`.
The static site's host cannot execute Payload. See the CMS README for migrations,
backups, environment configuration, and production build commands. The
[Coolify deployment guide](deploy/coolify.md) covers both Docker images,
administrator initialization, persistent storage, domains, and automatic rebuilds.

## Where to edit

- `content/landing.json`: initial copy for every main page section.
- `content/editor-defaults.ts` and `content/page-defaults.ts`: defaults for new
  shared settings, media controls and subpages.
- `content/landing-schema.ts`: shared build-time content contract.
- `content/links.ts`: link policy shared by Astro and Payload.
- `content/load-landing.ts`: optional published-content fetch during rendering.
- `content/releases.json`: release notes shown on the homepage, Devlog and
  Download, refreshed with `node scripts/sync-releases.mjs`.
- `cms/src/globals/Landing.ts`: matching editor fields and access rules.
- `src/pages/index.astro`: rendering of the CMS-authored section order.
- `src/components/AppWindow.astro` and `src/app-window/`: the Lomi windows, recorded
  from the desktop app with `bun run app-window`; the phone screens are
  simulator screenshots of the mobile app. See [the hero](docs/hero-scene.md).
- `src/components/Hero.astro`, `HomeRemote.astro`, `SharedSession.astro`: the
  scenes, played by `scene.ts` and `SceneToggle.astro`.
- `src/components/Footer.astro` and `signal-mark.ts`: footer and its dotted wordmark.
- `src/components/FeatureGallery.astro`: features.
- `src/components/CliCompatibility.astro` and `src/data/compatible-clis.ts`:
  the verified desktop CLI list.
- `src/components/HomeUpdates.astro`, `updates-carousel.ts` and `Faq.astro`.
- `src/components/NewsletterSection.astro`, `NewsletterSignup.astro` and
  `newsletter-signup.ts`: signup composition, markup and request lifecycle.
- `src/pages/devlog.astro` and `src/components/DevlogCard.astro`: the Devlog archive.
- `content/load-devlogs.ts`: published, paginated Devlog collection fetch.
- `cms/src/collections/Devlogs.ts`: episode drafts, thumbnails and publication.
- `src/components/DownloadPage.astro` and `src/lib/downloads.ts`: installers.
- `src/layouts/LegalLayout.astro` and `ResourceLayout.astro`: legal pages and guides.
- `src/components/Header.astro`: Product groups, responsive disclosure, and routing.
- `src/styles/global.css`: brand tokens, type, buttons and the pane mosaic.
- `src/data/site.ts`: fixed product/repository destinations.
- `src/layouts/Layout.astro`: metadata and font preload.

Payload's **Website** editor covers navigation and Product groups, footer and
socials, branding and colors, SEO, homepage layout, media, features,
newsletter and cookie messages, plus all four subpages. Images and videos can
be uploaded through the Media library. Built-in assets remain fallbacks.
See [the editing guide](docs/cms-editing.md) for field locations, templates,
media modes, publishing and the settings intentionally kept in code.
See [Devlog publishing](docs/devlog.md) to add the first episode.

## Download behavior

The hero, navigation and legacy CMS download links lead to `/download/`. It
offers seven installers: macOS DMG for Apple silicon and Intel, Windows EXE and
MSI, and Linux AppImage, DEB and RPM, plus the `yay -S lomi-bin` command for
Arch Linux and installation steps per system. Build-time links come from
`content/releases.json`; in the browser the latest GitHub release replaces them.
A visitor arriving from another page of the site gets the download started
automatically. The website does not install software.

## Newsletter

The newsletter renders near the end of the page. Its email field and submit button stay
disabled with an explicit unavailable message until `PUBLIC_NEWSLETTER_ENDPOINT`
is configured. Follow
[the auth service's setup](../auth-app/NEWSLETTER.md), including its operator
qualification and key rotation. The endpoint must be HTTPS and end
in exactly `/v1/newsletter/subscribe`, without credentials, a query, or fragment.
The existing backend subscribes immediately; there is no confirmation step.
The form shows success only for HTTP 202 with `{ "accepted": true }`. Pending
requests disable the button; failures retain the email for a retry. Without
JavaScript, the form stays disabled and explains that JavaScript is required.
The browser sends only an email, without credentials or provider keys. Remove
the obsolete `PUBLIC_PLUNK_API_KEY` from build/host settings.

```sh
PUBLIC_NEWSLETTER_ENDPOINT=https://auth.example.com/v1/newsletter/subscribe bun run build
```

## Feature demonstration videos

Recordings of the native Lomi window open from the feature gallery's **Watch the
recording** buttons. The MP4s and posters are in `src/assets/product/demos/`;
timing and camera cues are in `media/feature-demos/cues.json`. To prepare new
captures and render wallpaper compositions (and optional GIFs):

```sh
node scripts/prepare-feature-videos.mjs
node scripts/render-feature-demos.mjs --quality delivery
```

See [the composition documentation](media/feature-demos/README.md) for cue
coordinates and render options.

## Build and preview

```sh
bun run check
bun run test:pages # needs the dev server running
bun run build
bun run preview --port 4322
```

## Before launch

Review all copy, release readiness, and the screenshots.
Add any approved legal/privacy content appropriate to the final site. Configure
the real public origin, CMS storage/secret, and newsletter backend; connect a
deployment rebuild hook if desired. Then deploy the Astro `dist/` output when
ready.

The site is dark, uses local Mona Sans and Geist Mono fonts and Lomi's Signal
accent. The page ships no hydrated React islands; the JSX components render
static HTML and native elements provide interaction. There are no site trackers,
runtime Iconify calls, or external font requests. Asset provenance is recorded in
[docs/assets.md](docs/assets.md).
