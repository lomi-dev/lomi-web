# Mobile App page

The `/mobile-app/` page describes Lomi Mobile as an in-development companion
for Lomi Remote, with iOS and Android as target platforms. It does not link to
store listings or imply that public distribution is available.

The preview is an iPhone frame drawn in CSS (`IPhone.astro`, no Apple artwork) holding
`src/assets/product/mobile-app/workspace-home-dark.png`. Its entrance animation
is skipped with reduced motion. Below it, `SharedSession.astro` sits beside a
short list of capabilities.

The screen is an unchanged simulator screenshot of the real app with fictional
workspaces, taken together with [the shared session](hero-scene.md).

The page copy is static in `src/data/mobile-app.ts`, following the site's
existing guide-page pattern. It is intentionally independent of CMS page
defaults and schemas.
Gray Google Play and App Store badges are native disabled buttons with visible
Coming soon labels. They have no download URLs or click handlers.

The launch newsletter is on this page at `#mobile-newsletter`. It reuses
`NewsletterSignup.astro` and the existing `PUBLIC_NEWSLETTER_ENDPOINT` contract;
only the mobile page's submit and success wording is specialized. It submits
the email to the existing newsletter list, not a separate store waitlist. Launch
announcements can be sent to that list through the existing newsletter service.
This page does not introduce a release-triggered mail automation.

The opening contains the title, description and disabled store badges. The
standalone development badge and introductory action links have been removed.
The inline signup follows the CMS layout and is omitted when the newsletter
section is disabled. Without an endpoint or JavaScript, the form stays disabled
with an explicit message.

Product navigation starts with Features, followed by Remote and Mobile App in
both desktop and mobile menus. `activeProductGroups` also updates legacy CMS
workspace groups, removing Overview and adding the mobile route without
overwriting intentionally empty menus or unrelated custom groups.
