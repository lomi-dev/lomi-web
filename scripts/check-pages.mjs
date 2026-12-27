// Checks the running site in a browser: node scripts/check-pages.mjs [http://127.0.0.1:4321]
// Every page at five widths (status, one h1, no sideways scroll, no errors), then the interactive parts.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.argv[2] ?? 'http://127.0.0.1:4321';
const pages = ['/', '/download/', '/remote/', '/mobile-app/', '/devlog/', '/compare/', '/warp-alternative/', '/claude-code/', '/codex/',
  '/claude-code-and-codex/', '/security/', '/privacy/', '/terms/', '/cookies/'];
const browser = await chromium.launch();

async function open(options, path) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  await context.addInitScript(() => localStorage.setItem('lomi.cookie-consent', JSON.stringify({ version: 1, externalMedia: false, savedAt: Date.now() - 1000 })));
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  if (path) { await page.goto(base + path); await page.waitForTimeout(800); }
  return page;
}

const layout = [1440, 1024, 768, 390, 320].map(async (width) => {
  const page = await open({ viewport: { width, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of pages) {
    const response = await page.goto(base + path);
    const { overflow, headings } = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, headings: document.querySelectorAll('h1:not(.app-window h1)').length }));
    assert.deepEqual({ status: response.status(), overflow: Math.max(0, overflow), headings, errors }, { status: 200, overflow: 0, headings: 1, errors: [] }, `${path} at ${width}px`);
  }
});

async function missing() {
  const page = await open({});
  const response = await page.goto(`${base}/no-such-page`);
  assert.equal(response.status(), 404);
  assert.equal(await page.locator('h1').textContent(), 'Page not found.');
}

/** Typed in the app window at the very end of the hero's recording. */
const commitMessage = (page) => page.locator('.hero .app-window textarea[placeholder="Enter commit message"]').inputValue();

async function hero() {
  const page = await open({}, '/');
  await page.getByRole('button', { name: 'Replay the demo' }).first().waitFor({ timeout: 20_000 });
  assert.equal(await commitMessage(page), 'Filter tasks by status', 'the scene ends complete');
}

async function phone() {
  const page = await open({ viewport: { width: 390, height: 844 } }, '/');
  await page.locator('.hero .stage:visible').scrollIntoViewIfNeeded();
  await page.locator('.hero').getByRole('button', { name: 'Replay the demo' }).waitFor({ timeout: 20_000 });
  const frame = await page.locator('.hero .frame:visible').boundingBox();
  for (const text of ['Tasks filter by status', 'Covers open, done and all']) {
    const line = await page.locator('.hero .frame:visible').getByText(text).last().boundingBox();
    assert.ok(line.x >= frame.x && line.x + line.width <= frame.x + frame.width && line.y >= frame.y && line.y + line.height <= frame.y + frame.height, `a phone shows the agent that says "${text}"`);
  }
  // Without devlog episodes the section lists releases.
  for (const row of await page.locator('.releases a').all()) {
    const [text, link] = [await row.locator('span').boundingBox(), await row.boundingBox()];
    assert.ok(text.width > link.width * .7, 'a release summary uses the width of a phone');
  }
  assert.ok(await page.locator('#newsletter a[href="/download/"]').isVisible(), 'the page ends with a download');
}

async function shortScreen() {
  const page = await open({ viewport: { width: 1280, height: 640 } }, '/');
  const actions = await page.locator('.hero-cta a').all();
  assert.equal(actions.length, 2, 'the hero has two actions');
  for (const action of actions) {
    const { y, height } = await action.boundingBox();
    assert.ok(y + height <= 640, 'both hero actions show on a short screen');
  }
  for (const width of [390, 375, 320]) {
    await page.setViewportSize({ width, height: 700 });
    for (const action of actions) assert.ok(await action.evaluate((element) => element.scrollWidth <= element.clientWidth), `the hero action fits its button at ${width}px`);
  }
}

// The local cards show crops of the real settings: the crop has to keep the part the card is about.
async function local() {
  await Promise.all([1440, 768, 390].map(async (width) => {
    const page = await open({ viewport: { width, height: 900 } }, '/');
    await page.locator('#local').scrollIntoViewIfNeeded();
    for (const part of [['about', 'Apache 2.0'], ['keybinds', 'Add keybinding']]) {
      // One read in the page: the scene replaces its elements when the recording loads.
      const inside = await page.evaluate(([name, text]) => {
        const view = document.querySelector(`#local .view.${name}`), box = view.getBoundingClientRect();
        return [...view.querySelectorAll('.app-window *')].filter((element) => !element.children.length || element.matches('button')).some((element) => {
          const rect = element.getBoundingClientRect();
          return element.textContent.trim() === text && rect.left >= box.left && rect.right <= box.right && rect.top >= box.top && rect.bottom <= box.bottom;
        });
      }, part);
      assert.ok(inside, `${width}px: "${part[1]}" is inside its card`);
    }
  }));
}

async function features() {
  const page = await open({}, '/#features');
  await page.locator('[data-pick="4"]').click();
  await page.locator('[data-stage][data-step="git"]').waitFor();
  await page.locator('[data-stage]').getByText('Working tree clean').waitFor({ timeout: 20_000 }); // the recording commits the staged file
}

async function footer() {
  const page = await open({}, '/');
  const mark = page.locator('[data-signal-mark]');
  await mark.scrollIntoViewIfNeeded();
  await mark.locator('canvas').waitFor();
}

async function noScript() {
  const page = await open({ javaScriptEnabled: false }, '/');
  assert.ok(await page.locator('[data-signal-mark] svg').isVisible(), 'the footer wordmark shows without JavaScript');
  for (const text of await page.locator('[data-feature] .more p').all()) assert.ok(await text.isVisible(), 'every feature text shows without JavaScript');
}

async function reducedMotion() {
  const page = await open({ reducedMotion: 'reduce' }, '/');
  assert.equal(await commitMessage(page), 'Filter tasks by status', 'reduced motion shows the finished scene');
  await page.locator('[data-pick="3"]').click();
  await page.locator('[data-stage]').getByText('Restore workspace context').waitFor();
}

try {
  await Promise.all([...layout, missing(), hero(), phone(), shortScreen(), local(), features(), footer(), noScript(), reducedMotion()]);
  console.log(`${pages.length} pages and the interactive parts passed.`);
} finally {
  await browser.close();
}
