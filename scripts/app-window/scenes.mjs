// What happens in each recorded window. Times are milliseconds of the scene as the site plays it.
import { diffs, file, files, git, page, root, session, split, tab, terminal, workspace } from './project.mjs';
import { draw, phoneGrid, steps } from './remote-session.mjs';
import { blue, claude, codex, dim, green, prompt } from './tui.mjs';

const usage = [
  { cli: 'claude', windows: [{ label: 'Session (5h)', remainingPercent: 64, used: null, limit: null, unit: null, resetsAt: null }] },
  { cli: 'codex', windows: [{ label: '5h', remainingPercent: 82, used: null, limit: null, unit: null, resetsAt: null }] },
];
const running = (cli, pid) => ({ cwd: null, foregroundProgram: cli, titleCli: { cli, pid } });
const server = { cwd: null, foregroundProgram: 'npm run dev', titleCli: null };
/** The dev server keeps running in its pane; the app names it on the tab once it has run for a while. */
const serve = async (stage) => { await stage.demo((context) => { window.demo.contexts = { ...window.demo.contexts, server: context }; }, server); await stage.wait(2600); };
const npm = (script, command) => `\r\n\r\n> release-workspace@1.0.0 ${script}\r\n> ${command}\r\n\r\n`;
const request = (path) => `${dim('GET')} ${path} ${green('200')}\r\n`;
const change = (path, staged = false) => ({ path, originalPath: null, index: staged ? 'M' : ' ', worktree: staged ? ' ' : 'M' });
const title = (text) => `\x1b]0;${text}\x07`;
const turn = (state) => `\x1b]7501;app=codex:state=${state}\x07`;

/** Types into an agent's prompt, two characters a frame. */
async function type(stage, from, text, draw, step = 52) {
  let time = from;
  for (let count = 2; count < text.length + 2; count += 2) { await draw(text.slice(0, count)); await stage.at(time += step, 40); }
  return time;
}
const focusTerminal = (stage, index) => stage.demo((at) => document.querySelectorAll('.xterm-helper-textarea')[at].focus(), index);
/** A keyboard-style click, which opens an Explorer entry at once. */
const openEntry = (stage, name) => stage.demo((text) => [...document.querySelectorAll('.tree-entry')].find((entry) => entry.textContent === text).click(), name);
/** Ticks a checkbox of the Git panel: 0 is the first group, 1 its first file. */
const tick = (stage, index) => stage.demo((at) => document.querySelectorAll('.git-stage-toggle input')[at].click(), index);
const refreshGit = (stage, changes) => stage.demo((next) => { window.demo.git.changes = next; window.dispatchEvent(new Event('focus')); }, changes);

const filterFile = 'src/filterTasks.ts', testFile = 'tests/filterTasks.test.mjs';
const filterDiff = [[5, '-', '  return tasks.filter((t) => matches(t, text));'], [11, '+', '  return tasks'], [12, '+', '    .filter((t) => matches(t, text))'], [13, '+', '    .filter((t) => all || t.status === status)'], [14, '+', '    .sort(byTitle);']];
const testDiff = [[14, '+', 'test("filters by status", () => {'], [15, '+', '  const open = filterTasks('], [16, '+', '    tasks, "", "open");'], [17, '+', '  assert.equal(open.length, 1);'], [18, '+', '});']];

/** Types a command at a shell prompt; returns the time it was entered. */
async function run(stage, pane, from, command, step = 62) {
  let time = from;
  for (const character of command) { await stage.write(pane, character); await stage.at(time += step, 40); }
  return time + 200;
}
const base = { files, diffs, git: git(), usage: [], contexts: {} };
const gallery = { width: 960, height: 620 };

/** Claude Code edits a filter while Codex writes its tests: the work both hero windows show. */
const agents = {
  async prepare(stage) {
    const sizes = this.sizes = await stage.sizes();
    this.left = { log: [], input: '', busy: null }; this.right = { log: [], input: '', busy: null, title: '' };
    this.claude = (next = {}) => stage.write('claude', claude(sizes.claude, Object.assign(this.left, next)));
    this.codex = (next = {}) => stage.write('codex', codex(sizes.codex, Object.assign(this.right, next)));
    await stage.write('claude', title('✳ Claude Code')); await stage.write('codex', title('release-workspace') + turn('idle'));
    await this.claude(); await this.codex();
    await stage.wait(1200); await focusTerminal(stage, 0);
  },
  async play(stage) {
    const { left, right } = this; const ask = 'Add a status filter and sort by title', test = 'Write tests for the status filter';
    await type(stage, 500, ask, (input) => this.claude({ input }));
    await stage.write('claude', title('⠂ Status filter')); await this.claude({ input: '', log: [claude.user(ask)], busy: { frame: 0, verb: 'Orbiting', seconds: 0, tokens: 0 } }); await stage.at(1800);
    await focusTerminal(stage, 1); await stage.at(1950);
    await type(stage, 2000, test, (input) => this.codex({ input }));
    await stage.write('codex', turn('working')); await this.codex({ input: '', log: [codex.user(test)], busy: 0, title: 'Status filter tests' }); await stage.at(3050);
    const spin = (seconds, tokens) => { left.busy = { frame: left.busy.frame + 1, verb: 'Orbiting', seconds, tokens }; };
    const steps = [
      [3300, () => { spin(2, 38); left.log.push([dim('  Searched for 1 pattern, read 1 file')]); }],
      [3700, () => { spin(2, 96); right.busy = 1; right.log.push(codex.step('Explored', '', [`${blue('Read')} filterTasks.ts`])); }],
      [4100, () => { spin(3, 140); }],
      [4500, async () => { spin(3, 212); left.log.push([...claude.tool('Update', filterFile, ['Added 12 lines, removed 3 lines']), ...claude.diff(filterDiff)]); await refreshGit(stage, [change(filterFile)]); }],
      [4900, () => { spin(4, 268); right.busy = 2; }],
      [5400, async () => { spin(4, 301); right.busy = 3; right.log.push([...codex.step('Edited', `${testFile} (${green('+21')} -0)`), ...codex.diff(testDiff)]); await refreshGit(stage, [change(filterFile), change(testFile)]); }],
      [5800, () => { spin(5, 330); left.log.push(claude.tool('Bash', 'npm test', ['Running…'], false)); }],
      [6200, () => { spin(5, 352); right.busy = 4; }],
      [6700, () => { spin(6, 390); right.busy = 5; left.log[left.log.length - 1] = claude.tool('Bash', 'npm test', ['✔ 6 tests passed']); }],
      [7200, () => { spin(6, 431); right.log.push(codex.step('Ran', 'npm test', [dim('✔ 6 tests passed')])); }],
    ];
    for (const [time, step] of steps) { await step(); await this.claude(); await this.codex(); await stage.at(time, 160); }
    await stage.write('claude', title('✳ Status filter')); left.log.push(claude.say(['Tasks filter by status and sort by title.']), claude.done(7, '10:42 AM')); await this.claude({ busy: null }); await stage.at(7700);
    await stage.write('codex', turn('done')); right.log.push(codex.say(['Covers open, done and all.'])); await this.codex({ busy: null }); await stage.at(8200);
  },
};

export const scenes = {
  hero: {
    width: 1560, height: 880, poster: true,
    state: {
      session: session([
        workspace('w', 'Status filter', [tab('t1', 'Agents', split('s', 'horizontal', .5, terminal('claude'), terminal('codex')), 'claude'), file('f1', filterFile)]),
        workspace('w2', 'Release notes', [tab('t2', '', terminal('notes')), file('f2', 'README.md')]),
        workspace('w3', 'Issue triage', [tab('t3', '', terminal('triage')), tab('t4', '', terminal('server'))]),
      ], { left: 'workspaces', right: 'git', width: 228, rightWidth: 256 }),
      starts: ['claude', 'codex', 'notes', 'triage', 'server'], files, diffs, usage, git: git(),
      contexts: { claude: running('claude', 101), codex: running('codex', 102), notes: running('claude', 103), triage: running('codex', 104) },
    },
    async prepare(stage) {
      // The other workspaces start their terminals on the first visit and keep running.
      const visit = async (name) => { await stage.click(`.workspace-list-item[aria-label^="${name}"]`); await stage.wait(700); };
      await visit('Release notes'); await stage.write('notes', title('⠂ Draft the changelog'));
      await visit('Issue triage'); await stage.write('triage', title('Sort new issues') + turn('working'));
      await visit('Status filter');
      await agents.prepare.call(this, stage);
    },
    async play(stage) {
      await agents.play.call(this, stage);
      await tick(stage, 0); await refreshGit(stage, [change(filterFile, true), change(testFile, true)]); await stage.at(9000, 400);
      const message = 'Filter tasks by status', field = stage.page.getByPlaceholder('Describe what you changed');
      await field.focus();
      let time = 9300;
      for (let count = 2; count < message.length + 2; count += 2) { await field.fill(message.slice(0, count)); await stage.at(time += 52, 40); }
    },
  },

  // The six steps of the feature gallery share one window size.
  terminal: {
    ...gallery,
    state: { ...base, session: session([workspace('w', 'Release', [tab('t1', '', terminal('server')), file('f1', filterFile)])]), starts: ['server', 'tests'] },
    async prepare(stage) { await stage.write('server', prompt('release-workspace')); await focusTerminal(stage, 0); },
    async play(stage) {
      let time = await run(stage, 'server', 400, 'npm run dev');
      await stage.write('server', npm('dev', 'node scripts/serve.mjs')); await stage.at(time += 260);
      await stage.write('server', `${green('✔')} Ready in 214 ms\r\n  Local  ${blue('http://127.0.0.1:57107/')}\r\n\r\n`); await stage.at(time += 500);
      await stage.page.keyboard.press('Meta+d'); await stage.wait(700); await stage.write('tests', prompt('release-workspace')); await focusTerminal(stage, 1); await stage.at(time += 700, 200);
      await serve(stage); await stage.at(time += 300);
      time = await run(stage, 'tests', time + 200, 'npm test');
      await stage.write('tests', npm('test', 'node --test')); await stage.at(time += 300);
      // What Node's test runner prints.
      for (const [name, ms] of [['returns every task for an empty query', '0.52'], ['matches titles without case', '0.04'], ['filters by status', '0.03'], ['sorts tasks by title', '0.04']]) { await stage.write('tests', `${green(`✔ ${name}`)} ${dim(`(${ms}ms)`)}\r\n`); await stage.at(time += 260, 60); }
      await stage.write('tests', `${['tests 4', 'suites 0', 'pass 4', 'fail 0', 'cancelled 0', 'skipped 0', 'todo 0', 'duration_ms 74.67'].map((line) => blue(`ℹ ${line}`)).join('\r\n')}\r\n${prompt('release-workspace')}`); await stage.at(time += 360);
      for (const path of ['/', '/app.mjs', '/api/tasks']) { await stage.write('server', request(path)); await stage.at(time += 260); }
    },
  },

  panels: {
    ...gallery,
    state: {
      ...base, usage, session: session([
        workspace('w1', 'Release', [tab('t1', '', split('s', 'horizontal', .5, terminal('server'), terminal('tests'))), file('f1', 'README.md')]),
        workspace('w2', 'Feature preview', [tab('t2', '', terminal('claude')), file('f2', filterFile)]),
        workspace('w3', 'Review', [tab('t3', '', terminal('codex'))]),
      ], { left: 'workspaces' }), starts: ['server', 'tests', 'claude', 'codex'],
      contexts: { server: { ...server, foregroundProgram: 'npm start' }, claude: running('claude', 101), codex: running('codex', 102) },
    },
    async prepare(stage) {
      await stage.write('server', `${prompt('release-workspace', 'npm start')}${npm('start', 'node scripts/serve.mjs')}${green('✔')} Ready in 214 ms\r\n  Local  ${blue('http://127.0.0.1:57107/')}\r\n`);
      await stage.write('tests', `${prompt('release-workspace', 'npm test')}\r\n\r\n${green('✔')} 4 tests passed\r\n\r\n${prompt('release-workspace')}`);
      // The other workspaces start their terminals on the first visit.
      const row = this.row = (name) => `.workspace-list-item[aria-label^="${name}"]`;
      await stage.click(row('Feature preview')); await stage.wait(700); this.sizes = await stage.sizes();
      this.left = { log: [claude.user('Add a status filter and sort by title')], input: '', busy: { frame: 0, verb: 'Orbiting', seconds: 3, tokens: 75 } };
      this.claude = (next = {}) => stage.write('claude', claude(this.sizes.claude, Object.assign(this.left, next)));
      await stage.write('claude', title('⠂ Status filter')); await this.claude();
      await stage.click(row('Review')); await stage.wait(700); this.sizes = await stage.sizes();
      this.right = { log: [codex.user('Review the status filter')], input: '', busy: 2 };
      this.codex = (next = {}) => stage.write('codex', codex(this.sizes.codex, Object.assign(this.right, next)));
      await stage.write('codex', title('release-workspace') + turn('working')); await this.codex(); await stage.wait(1200);
      await stage.click(row('Release')); await stage.wait(500);
    },
    async play(stage) {
      const spin = () => { const { busy } = this.left; busy.frame++; busy.seconds++; busy.tokens += 61; };
      await stage.click(this.row('Feature preview')); await stage.at(1100, 350);
      spin(); this.left.log.push([dim('  Searched for 1 pattern, read 1 file')]); await this.claude(); await stage.at(1700);
      spin(); this.left.log.push([...claude.tool('Update', filterFile, ['Added 12 lines, removed 3 lines']), ...claude.diff(filterDiff)]); await this.claude(); await stage.at(2400);
      spin(); await this.claude(); await stage.at(3000);
      await stage.click(this.row('Review')); await stage.at(3600, 350);
      this.right.log.push(codex.step('Explored', '', [`${blue('Read')} filterTasks.ts`])); await this.codex({ busy: 4 }); await stage.at(4200);
      await stage.write('codex', turn('done')); this.right.log.push(codex.say(['The filter handles every status. No issues found.'])); await this.codex({ busy: null }); await stage.at(5200, 300);
    },
  },

  code: {
    ...gallery,
    state: { ...base, session: session([workspace('w', 'Release', [file('f0', 'README.md')])], { left: 'files' }) },
    async play(stage) {
      await openEntry(stage, 'src'); await stage.at(700, 350);
      await openEntry(stage, 'filterTasks.ts'); await stage.wait(900); await stage.at(1400, 200);
      await stage.page.locator('.cm-line', { hasText: '.sort(byTitle)' }).click(); await stage.page.mouse.move(0, 0); await stage.page.keyboard.press('End'); await stage.at(1900, 150);
      let time = 2000;
      await stage.page.keyboard.press('Backspace'); await stage.page.keyboard.press('Enter'); await stage.at(time += 160);
      const code = '.slice(0, 50);';
      for (let i = 0; i < code.length; i++) { await stage.page.keyboard.insertText(code[i]); await stage.at(time += 75, 40); }
      await stage.page.keyboard.press('Escape'); await stage.at(time += 300, 120);
      await stage.click('button:has-text("Save")'); await stage.at(time += 700, 400);
    },
  },

  expand: {
    ...gallery,
    state: { ...base, pageTitle: 'Release workspace', session: session([workspace('w', 'Release', [tab('t1', '', split('s', 'horizontal', .46, terminal('server'), { type: 'browser', id: 'web', url: 'http://127.0.0.1:57107/', title: 'Release workspace' })), file('f1', 'dashboard/index.html')])]), starts: ['server'] },
    async prepare(stage) { await stage.write('server', prompt('release-workspace')); await focusTerminal(stage, 0); },
    async play(stage) {
      let time = await run(stage, 'server', 400, 'npm run dev');
      await stage.write('server', `${npm('dev', 'node scripts/serve.mjs')}${green('✔')} Ready in 214 ms\r\n  Local  ${blue('http://127.0.0.1:57107/')}\r\n\r\n`); await stage.at(time += 500);
      await stage.demo((markup) => { window.demo.page = markup; }, page); await stage.write('server', request('/')); await stage.at(time += 600);
      for (const path of ['/app.mjs', '/api/tasks']) { await stage.write('server', request(path)); await stage.at(time += 260); }
      await serve(stage); await stage.at(time += 300);
    },
  },

  git: {
    ...gallery,
    state: { ...base, git: git([change(filterFile), change(testFile)]), session: session([workspace('w', 'Release', [{ type: 'diff', id: 'd1', title: 'filterTasks.ts', root, relative: filterFile, staged: false }, tab('t1', '', terminal('server'))])], { right: 'git' }) },
    async play(stage) {
      await tick(stage, 1); await refreshGit(stage, [change(filterFile, true), change(testFile)]); await stage.at(1000, 400);
      await tick(stage, 2); await refreshGit(stage, [change(filterFile, true), change(testFile, true)]); await stage.at(1800, 400);
      const message = 'Filter tasks by status', field = stage.page.getByPlaceholder('Describe what you changed');
      await field.focus(); let time = 2200;
      for (let count = 2; count < message.length + 2; count += 2) { await field.fill(message.slice(0, count)); await stage.at(time += 60, 40); }
      await stage.click('.commit-button'); await stage.wait(600); await refreshGit(stage, []); await stage.at(time += 800, 500);
      await stage.click('.source-pages button:has-text("History")'); await stage.at(time += 1000, 500);
    },
  },

  spark: {
    ...gallery,
    state: {
      ...base, usage: [usage[0]], thread: { threadId: 'a'.repeat(32), project: root, kind: 'cli', instanceId: 'claude', model: 'claude-sonnet-5-5', title: 'New chat', cwd: root, revision: 1, createdMs: 1, updatedMs: 1, streaming: false, effort: null, permissions: 'read-only', workspace: 'project' },
      chatSettings: { version: 1, revision: 1, apiProviders: [], cliProviders: [{ instanceId: 'claude', cli: 'claude', label: 'Claude Code', enabled: true, models: [] }], defaults: { instanceId: 'claude', model: 'claude-sonnet-5-5', effort: null, fallback: null, permissions: 'read-only', workspace: 'project' }, behavior: { sendKey: 'enter', systemInstructions: '', maxOutputTokens: null }, autoDetected: ['claude'] },
      session: session([workspace('w', 'Release', [{ type: 'thread', id: 'c1', title: 'New chat', threadId: null }, file('f1', filterFile)])]),
    },
    async prepare(stage) { await stage.wait(800); await stage.page.locator('.ProseMirror').first().focus(); },
    async play(stage) {
      const question = 'How does filterTasks handle an empty query?';
      let time = 400;
      for (let count = 0; count < question.length; count += 2) { await stage.page.keyboard.insertText(question.slice(count, count + 2)); await stage.at(time += 48, 40); }
      await stage.page.keyboard.press('Enter'); await stage.at(time += 350, 300);
      const activity = (status) => stage.demo((next) => window.demo.activity(next), { id: 'r', kind: 'read', title: filterFile, status, at: 0, detail: null, diff: null });
      await activity('running'); await stage.at(time += 500, 200); await activity('completed'); await stage.at(time += 600, 200);
      const answer = 'An empty query returns every task. `filterTasks` trims the text first:\n\n```ts\nconst text = query.trim().toLocaleLowerCase();\n```\n\n- **Empty or only spaces:** `text` is empty, and every title contains it.\n- **Status:** it still applies, so `"open"` keeps only open tasks.\n- **Order:** the result is sorted by title either way.';
      for (const part of answer.match(/[\s\S]{1,14}/g)) { await stage.demo((text) => window.demo.reply(text), part); await stage.at(time += 85, 70); }
      await stage.demo(() => window.demo.finish()); await stage.at(time += 400, 400);
    },
  },

  // The computer of the "same session on two screens" section. A phone shows the terminal, so the Host has sized it
  // to the phone and this pane scales that grid; phone/ captures the other screen of the same steps.
  remote: {
    width: 800, height: 560, poster: true,
    state: { ...base, usage: [usage[0]], session: session([workspace('w', 'Release', [tab('t1', 'Release notes', terminal('claude'))])]), starts: ['claude'], contexts: { claude: running('claude', 101) } },
    async prepare(stage) {
      this.show = async (step) => { await stage.write('claude', title(`${step.busy ? '⠂' : '✳'} Release notes`)); await stage.write('claude', draw(phoneGrid, step)); };
      await stage.resize('claude', phoneGrid); await stage.wait(600);
      await this.show(steps[0]); await focusTerminal(stage, 0); await stage.wait(1200);
    },
    async play(stage) { for (const step of steps.slice(1)) { await this.show(step); await stage.at(step.at, 60); } },
  },
};

/** Opens a page of the app's settings the way its menu does. */
const settings = (page, play = async () => {}) => ({
  width: 800, height: 640, // the app's narrowest window
  state: { ...base, session: session([workspace('w', 'Release', [file('f1', filterFile)])]) },
  async prepare(stage) {
    await stage.demo((name) => window.demo.emit('settings-tab-requested', { revision: 1, page: name }), page);
    await stage.page.waitForSelector('.settings-page', { timeout: 15000 }); await stage.wait(900);
    // The site shows no version numbers.
    await stage.demo(() => { const text = document.createTreeWalker(document.querySelector('.settings-page'), NodeFilter.SHOW_TEXT); while (text.nextNode()) if (/^\d+\.\d+\.\d+$/.test(text.currentNode.data.trim())) text.currentNode.data = ''; });
  },
  play,
});
scenes.about = settings('about');
scenes.keybinds = settings('keybinds', async (stage) => {
  const field = stage.page.getByPlaceholder('Search keybindings'), word = 'split';
  await field.focus(); let time = 700;
  for (let count = 1; count <= word.length; count++) { await field.fill(word.slice(0, count)); await stage.at(time += 90, 60); }
});
// Where Lomi keeps its data on a Mac: names from the app's own code.
scenes.local = {
  ...gallery,
  state: { ...base, session: session([workspace('w', 'Release', [tab('t1', '', terminal('shell')), file('f1', filterFile)])]), starts: ['shell'] },
  async prepare(stage) { await stage.write('shell', prompt('release-workspace')); await focusTerminal(stage, 0); },
  async play(stage) {
    let time = await run(stage, 'shell', 300, 'cd ~/Library/Application\\ Support/dev.lomi.desktop', 26);
    const here = `${dim('dev.lomi.desktop')} ${green('❯')} `;
    await stage.write('shell', `\r\n\r\n${here}`); await stage.at(time += 200);
    time = await run(stage, 'shell', time + 300, 'tree -L 2');
    const lines = [blue('.'), `├── ${blue('ai-chat')}`, `│   ├── ${blue('attachments')}`, '│   ├── settings.json', '│   └── threads.sqlite', '├── editor-preferences.json', '├── keybindings.json', '├── notifications.json', '├── session.json', '├── terminal-preferences.json', `└── ${blue('themes')}`];
    await stage.write('shell', `\r\n${lines.join('\r\n')}\r\n\r\n${here}`); await stage.at(time += 240);
    time = await run(stage, 'shell', time + 700, 'security find-generic-password -s dev.lomi.desktop.providers | head -1', 26);
    await stage.write('shell', `\r\nkeychain: "/Users/alex/Library/Keychains/login.keychain-db"\r\n\r\n${here}`); await stage.at(time += 260);
  },
};
// The Remote page shows the workspaces across the full page.
scenes.workspaces = { ...scenes.panels, width: 1320, height: 760 };
// Phones show the same work in the app's narrowest window, with one agent above the other.
scenes['hero-phone'] = {
  ...agents, width: 800, height: 900,
  state: {
    ...base, session: session([workspace('w', 'Status filter', [tab('t1', 'Agents', split('s', 'vertical', .5, terminal('claude'), terminal('codex')), 'claude'), file('f1', filterFile)])]),
    starts: ['claude', 'codex'], contexts: { claude: running('claude', 101), codex: running('codex', 102) },
  },
};
