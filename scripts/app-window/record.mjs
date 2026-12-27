// Records the windows shown on the site from the real Lomi interface: `bun run app-window [scene…]`.
// Needs the desktop app's repository next to this one. Nothing is drawn here: the app's own code renders a demo
// project over backend.js, and its DOM and the CSS rules it uses are written to src/app-window/.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import postcss from 'postcss';
import sharp from 'sharp';
import { scenes } from './scenes.mjs';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const app = process.env.LOMI_APP ?? here('../../../lomi');
const out = here('../../src/app-window/');
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(scenes);
const shots = process.env.SHOTS;

// The app's last commit, unpacked outside its repository: unfinished edits there never reach the site.
const commit = execFileSync('git', ['-C', app, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
const source = join(tmpdir(), 'lomi-app-window', commit, 'lomi');
if (!existsSync(source)) {
  mkdirSync(source, { recursive: true });
  execFileSync('tar', ['-x', '-C', source], { input: execFileSync('git', ['-C', app, 'archive', 'HEAD'], { maxBuffer: 2 ** 30 }) });
  symlinkSync(join(app, 'node_modules'), join(source, 'node_modules'));
  for (const shared of ['lomi-remote', 'remote-web']) symlinkSync(join(app, '..', shared), join(source, '..', shared)); // the app imports code of both
}
let origin = process.env.LOMI_APP_URL, server;
if (!origin) {
  origin = 'http://127.0.0.1:1431';
  const options = { root: source, configFile: join(source, 'vite.config.ts'), cacheDir: join(source, '.vite'), server: { host: '127.0.0.1', port: 1431, strictPort: true, hmr: false, fs: { strict: false } } };
  server = spawn(process.execPath, ['--input-type=module', '-e', `import { createServer } from ${JSON.stringify(join(source, 'node_modules/vite/dist/node/index.js'))}; await (await createServer(${JSON.stringify(options)})).listen();`], { cwd: source, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; i < 100; i++) { try { await fetch(origin); break; } catch { await new Promise((done) => setTimeout(done, 200)); } }
  if (process.env.SERVE) { console.log(`${origin} serves lomi ${commit}`); await new Promise(() => {}); }
}

const browser = await chromium.launch();
const rulesOf = (css) => {
  const rules = [];
  postcss.parse(css).walkRules((rule) => { if (!/keyframes/.test(rule.parent.name ?? '')) for (const selector of rule.selectors) rules.push({ rule, selector }); });
  return rules;
};
const matched = new Map(); // css text -> Set of selector positions
const recordings = {};

async function record(name) {
  const scene = scenes[name];
  const context = await browser.newContext({ viewport: { width: scene.width, height: scene.height }, deviceScaleFactor: 2, colorScheme: 'dark', reducedMotion: 'no-preference' });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', (error) => console.error(`${name}: ${error.message}\n${(error.stack ?? '').split('\n').slice(1, 3).join('\n')}`));
  await page.addInitScript({ content: readFileSync(here('backend.js'), 'utf8') });
  await page.addInitScript((state) => Object.assign(window.demo, state), scene.state);
  await page.goto(origin);
  await page.waitForSelector('.statusbar', { timeout: 15000 });
  await page.waitForTimeout(1500);
  await page.addScriptTag({ content: readFileSync(here('capture.js'), 'utf8') });

  const frames = [];
  let first = '', time = 0, css = '';
  /** Reads the app's styles again when they changed: terminals and editors add theirs as they open. */
  const readStyles = async () => {
    const now = (await page.evaluate(() => [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n'))).replace(/xterm-dom-renderer-owner-\d+/g, 'xterm-owner');
    if (now === css) return;
    css = now;
    if (!matched.has(css)) matched.set(css, new Set());
    await page.evaluate((options) => window.capture.styles(options), {
      selectors: rulesOf(css).map(({ selector }) => selector.replace(/\.xterm-owner/g, '[class*="xterm-dom-renderer-owner"]')),
      attributes: [...new Set([...css.matchAll(/\[([\w-]+)[\]=~^$*|]|attr\(([\w-]+)/g)].map(([, tested, shown]) => tested ?? shown))].filter((attribute) => !['id', 'title'].includes(attribute)),
      classes: [...new Set([...css.matchAll(/\.(-?[_a-zA-Z\u0080-\uffff][\w\u0080-\uffff-]*)/g)].map(([, className]) => className)), ...Array.from({ length: 9 }, (_, index) => `xterm-dom-renderer-owner-${index}`)],
    });
  };
  const stage = {
    page, demo: (run, arg) => page.evaluate(run, arg),
    sizes: () => page.evaluate(() => window.demo.sizes),
    write: (pane, text) => page.evaluate(([id, value]) => window.demo.write(id, value), [pane, text]),
    resize: (pane, size) => page.evaluate(([id, value]) => window.demo.resize(id, value), [pane, size]),
    wait: (ms) => page.waitForTimeout(ms),
    /** Clicks without leaving a hovered control behind. */
    click: async (selector, options = {}) => { await page.locator(selector).filter({ visible: true }).first().click(options); await page.mouse.move(0, 0); },
    /** Records what changed as the frame at `ms`. */
    async at(ms, settle = 90) {
      time = ms;
      await page.waitForTimeout(settle);
      await readStyles();
      const { html, ops, matched: hits } = await page.evaluate(() => window.capture.snap());
      hits.forEach((index) => matched.get(css).add(index));
      if (html) first = html; else if (ops.length) frames.push([ms, ops]);
    },
  };
  await scene.prepare?.(stage);
  await page.waitForTimeout(400);
  await stage.at(0);
  if (shots) await page.screenshot({ path: join(shots, `${name}-first.png`) });
  try { await scene.play(stage); } catch (error) { if (shots) await page.screenshot({ path: join(shots, `${name}-error.png`) }); throw error; }
  if (shots) await page.screenshot({ path: join(shots, `${name}-last.png`) });
  const poster = scene.poster && await page.screenshot();

  // The site replays the same patches; the result must be the window the app ended with.
  const last = await page.evaluate(() => window.capture.current());
  const player = readFileSync(here('../../src/components/app-window.ts'), 'utf8').replace(/^export interface[^\n]*|^type Op[^\n]*/gm, '').replace('export function applyOps(root: Node, ops: Op[]): void', 'function applyOps(root, ops)').replace(/<Node>| as (Text|HTMLElement|HTMLInputElement)/g, '');
  const wrong = await page.evaluate(([code, html, list, wanted]) => {
    const apply = new Function(`${code}; return applyOps;`)();
    const parse = (text) => { const doc = document.implementation.createHTMLDocument(); doc.body.innerHTML = text; return doc.body.firstChild; };
    const site = parse(html), app = parse(wanted);
    for (const [, ops] of list) apply(site, ops);
    if (site.isEqualNode(app)) return '';
    const find = (a, b) => { const index = [...a.childNodes].findIndex((node, i) => !b.childNodes[i] || !node.isEqualNode(b.childNodes[i])); return index < 0 || a.childNodes[index].nodeType === 3 || !b.childNodes[index] ? `site ${a.outerHTML.slice(0, 400)}\napp ${b.outerHTML.slice(0, 400)}` : find(a.childNodes[index], b.childNodes[index]); };
    return find(site, app);
  }, [player, first, frames, last]);
  if (wrong) throw new Error(`${name}: replaying differs from the app\n${wrong}`);
  const missing = await page.evaluate(() => [...window.demo.missing].join(' '));
  if (process.env.DEBUG) console.log(`${name} asked for: ${missing}`);
  recordings[name] = { width: scene.width, height: scene.height, first, last, poster, frames };
  console.log(`${name}: ${frames.length} frames, ${Math.round(JSON.stringify({ first, frames }).length / 1024)} KB, ends at ${time} ms`);
  await context.close();
}

try {
  for (let i = 0; i < names.length; i += 5) await Promise.all(names.slice(i, i + 5).map(record));
  mkdirSync(out, { recursive: true });
  for (const [name, { last, poster, ...recording }] of Object.entries(recordings)) {
    writeFileSync(join(out, `${name}.json`), JSON.stringify(recording));
    writeFileSync(join(out, `${name}.html`), last);
    // A picture of the finished window for small places; macOS draws the three buttons, so they are added here as on the page.
    if (poster) await sharp(await sharp(poster).composite([{ input: join(out, 'traffic-lights.png'), left: 28, top: 30 }]).toBuffer()).resize(960).webp({ quality: 86 }).toFile(join(out, `${name}.webp`));
  }
  if (names.length === Object.keys(scenes).length) writeFileSync(join(out, 'app.css'), stylesheet());
  else console.log('app.css not written: it needs every scene.');
} finally { await browser.close(); server?.kill(); }

function stylesheet() {
  const kept = new Map(), order = [], frames = new Map();
  // Scenes load different run-time styles, so their sheets are merged with every rule after the one it follows in its own sheet.
  const html = Object.values(recordings).map((recording) => JSON.stringify(recording)).join('');
  for (const [css, hits] of matched) {
    const seen = new Map();
    let last = -1, current = null, place = '';
    rulesOf(css).forEach(({ rule, selector }, index) => {
      if (rule !== current) {
        current = rule;
        const text = `${rule.parent.params ?? ''}|${rule}`;
        seen.set(text, (seen.get(text) ?? 0) + 1);
        place = `${text}#${seen.get(text)}`;
        const known = order.indexOf(place, last + 1);
        if (known >= 0) last = known; else order.splice(++last, 0, place);
      }
      if (!hits.has(index)) return;
      const around = [];
      for (let parent = rule.parent; parent?.type === 'atrule'; parent = parent.parent) {
        const condition = parent.params;
        if (parent.name === 'media' && /hover: none|pointer: coarse/.test(condition)) return;
        // The window's own size decides, as in the app; not the visitor's screen.
        around.unshift(parent.name === 'media' && /width|height/.test(condition) ? condition.split(',').map((part) => `@container lomi-app ${part.trim()}`) : [`@${parent.name} ${condition}`]);
      }
      const root = /^(html|:root|body|#root)/.test(selector);
      const site = selector
        .replace(/:focus-visible|:focus-within|:focus/g, (state) => `[data-${state.slice(1)}]`)
        .replace(/\.(-?[_a-zA-Z\u0080-\uffff][\w\u0080-\uffff-]*)/g, '.a-$1')
        .replace(/^(html|:root)/, '.lomi-app.lomi-app').replace(/^body\b/, '.lomi-app .lomi-body').replace(/#root\b/, '.lomi-root').replace(/ body\b/, ' .lomi-body');
      const full = /^#root/.test(selector) ? `.lomi-app ${site}` : root ? site : `.lomi-app ${site}`;
      // WKWebView's own monospace is Menlo; other browsers would pick Courier.
      const body = rule.nodes.filter((node) => node.type === 'decl').map((node) => `${node.prop}: ${node.value.replace('"Liberation Mono", monospace', '"Liberation Mono", Menlo, monospace').replace(/([\d.]+)(?:d|s|l)?v([wh])\b/g, 'calc(var(--app-$2) * $1)')}${node.important ? ' !important' : ''}`);
      if (!kept.has(place)) kept.set(place, { around, body, selectors: new Set() });
      kept.get(place).selectors.add(full);
    });
    postcss.parse(css).walkAtRules(/keyframes$/, (rule) => frames.set(rule.params, rule.nodes.map((step) => `${step.selector} { ${step.nodes.map(String).join('; ')} }`).join(' ')));
  }
  const rules = order.filter((id) => kept.has(id)).map((id) => kept.get(id));
  const text = () => rules.map((rule) => rule.body.join(';')).join(';');
  // Only the variables something reads.
  for (let before = -1; before !== text().length;) {
    before = text().length;
    const all = text() + html;
    for (const rule of rules) rule.body = rule.body.filter((declaration) => { const [, variable] = declaration.match(/^(--[\w-]+):/) ?? []; return !variable || all.includes(`var(${variable})`) || all.includes(`var(${variable},`) || all.includes(`var(${variable} `); });
  }
  const written = [];
  const animations = new Set();
  for (const { around, body, selectors } of rules) {
    if (!body.length) continue;
    const declarations = body.map((declaration) => (/^(--[\w-]+|animation(-name)?):/.test(declaration) ? declaration.replace(/[\w-]+/g, (word, offset) => (offset && frames.has(word) ? (animations.add(word), `a-${word}`) : word)) : declaration)).join('; ');
    // A list of conditions means "or"; container queries have no commas, so the rule repeats.
    let blocks = [`${[...selectors].join(', ')} { ${declarations} }`];
    for (const conditions of [...around].reverse()) blocks = blocks.flatMap((block) => conditions.map((condition) => `${condition} { ${block} }`));
    written.push(...blocks);
  }
  const base = readFileSync(here('base.css'), 'utf8');
  const lines = [...new Set(written)];
  return `/* Written by scripts/app-window/record.mjs from the styles of lomi ${commit}. Do not edit. */\n${base}${[...animations].map((animation) => `@keyframes a-${animation} { ${frames.get(animation)} }`).join('\n')}\n${lines.join('\n')}\n`;
}
