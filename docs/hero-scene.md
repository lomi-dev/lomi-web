# Hero and the app window

The first screen of `/`, in `src/components/Hero.astro`: the headline, description and
actions (`src/components/hero/Actions.astro`), and one flat Lomi window
below them at the full content width.

## The window is the app

Every Lomi window on the site is recorded from the desktop app, never drawn by
hand: the hero, the [feature gallery](feature-gallery.md), the shared session, the
Remote page and the Product menu pictures.

```sh
bun run app-window            # every scene and the styles
bun run app-window hero git   # only these scenes, keeping app.css
```

`scripts/app-window/record.mjs` takes the last commit of the app from `../lomi`
(uncommitted work never reaches the site), serves its real interface and plays the
scenes in Chromium. It writes to `src/app-window/`:

- `<scene>.json`: the first markup and the timed changes.
- `<scene>.html`: the finished window, sent by the server.
- `app.css`: only the app's own rules that the scenes use, scoped to `.lomi-app`.
- `hero.webp`, `remote.webp`: pictures for the Product menu.

Before writing, it replays the changes with the site's own code and stops if the
result differs from the app. Run it again after the app's interface changes, with
the app's dependencies installed.

- `scenes.mjs`: what happens in each window. Clicks and typing are real input.
- `project.mjs`: the demo project; `tui.mjs`: the output of the two CLIs.
- `backend.js`: answers the app's native calls (files, Git, terminals, chat).
- `capture.js`: turns the live page into markup and changes.
- `base.css`: isolates the window from the site's styles.

The second screen of the shared session is the real mobile app, photographed in the
iOS simulator with a fictional account. Lomi Mobile is not public, so its capture script,
`scripts/app-window/phone.mjs`, is ignored by Git and stays with the maintainers. The first
screenshot, and the parts of later ones that differ from it, are in
`src/assets/product/mobile-app/terminal/`. Beside it are the finished session,
`terminal.webp`, and the home screen, `workspace-home-dark.png`; the Product menu shows both.

Both screens play the steps in `remote-session.mjs`, in one grid: while a phone shows a
terminal, Lomi sizes that terminal to the phone and the computer scales it. If the
phone's grid changes, update `phoneGrid` and record `remote` again.

Three things are not in the app's markup and are added: the macOS window buttons
(`traffic-lights.png`, cut from a real screenshot), the page inside the browser
panel, and block characters, which the app's accelerated terminal draws as shapes.
Do not edit the generated files.

## Playback

`AppWindow.astro` places a window and scales it to its column; `min` is the
smallest scale, below which the window is cut on the right. Inside a `[data-scene]`
root, `scene.ts` loads the recording shortly before it is seen and plays it once,
only while visible. Elements with `data-at`, `data-until` (ms) and `data-type`
share its clock; the phone in `SharedSession.astro` uses them with the times of the
`remote` scene. `SceneToggle.astro` pauses and replays.

Without JavaScript or with reduced motion the finished window is shown and there
is no toggle. The window is inert and hidden from assistive technology; a short
text summary describes it.

## Layout

The window shows the whole product in one picture: three workspaces on the left,
Claude Code and Codex side by side, and Git on the right. It sits in a thin frame
whose corners carry the only colour, violet and Signal. Keep it flat: no tilt, glow
or shapes over or behind the window.

CLI names in the description get their icons from `src/data/compatible-clis.ts`.
The headline is the page's largest type (`--display-size` in `global.css`), at the left
like every other section, with the description and actions side by side under it so the
window still starts on the first screen. The closing newsletter section repeats that size.

Below 768px another recording, `hero-phone`, takes its place: the same work in the
app's narrowest window, with Claude Code above Codex, so a phone shows both agents.
Each screen loads only its own recording. Below 640px the actions share the full width.

## The local cards

`src/components/LocalPrinciples.astro` shows the real app above each statement, in
the order of the CMS items: `local` (the app's data folder in a terminal), `about`
and `keybinds` (two pages of the settings). Items after the third have text only.
The settings are recorded in the app's narrowest window, 800px, and cropped to
their list; the crop offsets in the styles are positions in that window, so check
them after the settings change. `about` is recorded without the version number.

## CMS

The CMS controls the headline, description and both actions. Its accent, preview
alt, poster, video and player fields are not rendered.

## Checks

`bun run test:pages` covers every page at five widths, the scene, a short screen,
reduced motion and JavaScript disabled. Look at the hero at desktop, tablet and
phone widths after changing it.
