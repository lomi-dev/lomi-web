// Draws Claude Code and Codex the way they look in a Lomi terminal: lists of ANSI lines for one screen.
const rgb = (color) => color.join(';');
const paint = (code) => (text) => `\x1b[${code}m${text}\x1b[0m`;
export const fg = (...color) => paint(`38;2;${rgb(color)}`);
export const bold = paint('1'), dim = fg(136, 136, 136), white = fg(255, 255, 255), green = paint('32'), blue = paint('34'), cyan = paint('36');
const clay = fg(215, 119, 87), amber = fg(255, 193, 7), path = fg(177, 185, 249);
const width = (line) => [...line.replace(/\x1b\[[\d;]*m/g, '')].length;
const fill = (line, cols, bg) => `\x1b[48;2;${rgb(bg)}m${line.replaceAll('\x1b[0m', `\x1b[0m\x1b[48;2;${rgb(bg)}m`)}${' '.repeat(Math.max(0, cols - width(line)))}\x1b[0m`;
const clip = (text, cols) => ([...text].length > cols ? [...text].slice(0, cols).join('') : text);

/** One full repaint; `cursor` is [row, column] from 0. */
export const screen = (lines, cursor) => `\x1b[?25l\x1b[H${lines.map((line) => `${line}\x1b[K`).join('\r\n')}\x1b[${cursor[0] + 1};${cursor[1] + 1}H\x1b[?25h`;

const layout = (top, bottom, rows) => {
  const room = rows - bottom.length;
  const shown = top.length > room ? top.slice(top.length - room) : top;
  return [...shown, ...Array(room - shown.length).fill(''), ...bottom];
};

const spinner = ['·', '✢', '✳', '✶', '✻', '✽', '✻', '✶', '✳', '✢'];
export function claude({ cols, rows }, { cwd = '~/Projects/release-workspace', log = [], input = '', busy = null, ask = null, mode = 'auto' }) {
  const top = ['',
    `${clay(' ▐▛███▜▌')}   ${bold(white('Claude Code'))} ${dim('v2.1.330')}`,
    `${clay('▝▜█████▛▘')}  ${dim('Opus 5.5 · Claude Max')}`,
    `${clay('  ▘▘ ▝▝')}    ${dim(cwd)}`,
    ...log.flatMap((item) => ['', ...item.map((line) => (typeof line === 'function' ? line(cols) : line))])];
  const rule = dim('─'.repeat(cols));
  const status = mode === 'auto' ? `  ${amber('⏵⏵ auto mode on')} ${dim(`(shift+tab to cycle)${busy ? ' · esc to interrupt' : ''}`)}` : `  ${dim('? for shortcuts')}`;
  if (ask) return screen(layout(top, ['', ...ask(cols)], rows), [rows - 1, 0]);
  const working = busy ? [`${clay(`${spinner[busy.frame % spinner.length]} ${busy.verb}…`)} ${dim(`(${busy.seconds}s · ↓ ${busy.tokens} tokens)`)}`, ''] : [];
  return screen(layout(top, ['', ...working, rule, `${white('❯')} ${white(input)}`, rule, status], rows), [rows - 3, 2 + [...input].length]);
}
claude.user = (text) => [(cols) => fill(`${dim('❯')} ${white(text)}`, cols, [55, 55, 55])];
claude.tool = (name, detail, result = [], done = true) => [`${done ? green('●') : dim('●')} ${bold(white(name))}${white(`(${detail})`)}`, ...result.map((line, index) => (typeof line === 'function' ? line : `  ${index ? '  ' : dim('⎿ ')} ${line}`))];
claude.say = (text) => text.map((line, index) => `${index ? ' ' : white('●')} ${line}`);
claude.done = (seconds, time) => [dim(`✻ Worked for ${seconds}s · done ${time}`)];
claude.diff = (rows) => rows.map(([number, sign, code]) => (cols) => {
  const line = `${String(number).padStart(7)} ${sign}${code}`;
  return `     ${sign === ' ' ? `${dim(line.slice(5, 7))} ${line.slice(8)}` : fill(white(clip(line.slice(5), cols - 5)), cols - 5, sign === '+' ? [34, 92, 43] : [122, 41, 54])}`;
});
claude.path = path;

export function codex({ cols, rows }, { cwd = '~/Projects/release-workspace', log = [], input = '', busy = null, title = '' }) {
  const top = ['', `  ${blue('>_')} ${bold(white('OpenAI Codex'))} ${dim('(v0.171.0)')}`, `     ${dim(cwd)}`,
    ...log.flatMap((item) => ['', ...item.map((line) => (typeof line === 'function' ? line(cols) : line))])];
  const box = [38, 38, 38];
  const working = busy === null ? [] : [`${white('•')} ${dim('Working (')}${dim(`${busy}s • `)}${bold(white('esc'))}${dim(' to interrupt)')}`, ''];
  const named = title && 27 + cwd.length + title.length <= cols;
  const footer = `  ${fg(236, 220, 160)('GPT-6.2-Astra xhigh')} ${dim('·')} ${green(cwd)}${named ? ` ${dim('·')} ${cyan(title)}` : ''}`;
  const bottom = ['', ...working, fill('', cols, box), fill(`${bold(white('›'))} ${input ? white(input) : dim('Ask Codex to do anything')}`, cols, box), fill('', cols, box), footer, `  ${bold(white('←'))} ${dim('for agents ·')} ${bold(white('?'))} ${dim('for shortcuts')}`];
  return screen(layout(top, bottom, rows), [rows - 4, 2 + [...input].length]);
}
codex.user = (text) => { const box = [48, 48, 48]; return [(cols) => fill('', cols, box), (cols) => fill(`${dim('›')} ${white(text)}`, cols, box), (cols) => fill('', cols, box)]; };
codex.step = (name, rest = '', details = []) => [`${dim('•')} ${bold(white(name))}${rest ? ` ${rest}` : ''}`, ...details.map((line, index) => (typeof line === 'function' ? line : `  ${dim(index ? ' ' : '└')} ${line}`))];
codex.say = (text) => text.map((line, index) => `${index ? ' ' : dim('•')} ${line}`);
codex.done = (seconds, time) => [dim(`  Worked for ${seconds}s • ${time}`)];
codex.diff = (rows) => rows.map(([number, sign, code]) => (cols) => {
  const line = clip(`${String(number).padStart(4)} ${sign}${code}`, cols - 4);
  return `    ${sign === '+' ? fill(green(line), cols - 4, [33, 58, 43]) : sign === '-' ? fill(paint('31')(line), cols - 4, [74, 34, 29]) : line}`;
});

/** A plain shell prompt, as in the demo project's zsh. */
export const prompt = (folder, command = '') => `${dim(folder)} ${white('main')} ${green('❯')} ${white(command)}`;
