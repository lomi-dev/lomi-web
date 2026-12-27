// The terminal session both screens of the remote section show. The computer (scenes.mjs) and the phone (phone/)
// draw the same steps in the same grid: while a phone shows a terminal, the Host sizes that terminal to the phone.
import { claude, dim } from './tui.mjs';

const rule = (cols) => claude.path('─'.repeat(cols));
const question = (cols) => [rule(cols), ` ${claude.path('Bash command')}`, '', '   npm run check-links', '', ' Do you want to proceed?', ` ${claude.path('❯ 1. Yes')}`, '   2. No', '', ` ${dim('Esc to cancel')}`];
const started = [claude.user('Update the release notes and check every link'), claude.tool('Update', 'README.md', ['Added 14 lines, removed 3 lines'])];
const checked = [...started, claude.tool('Bash', 'npm run check-links', ['42 links checked, 0 broken'])];
const ready = [...checked, claude.say(['The release notes are ready to review.'])];
const busy = (frame, seconds, tokens) => ({ frame, verb: 'Orbiting', seconds, tokens });
const reply = 'Commit it as docs';

/** The grid the phone's terminal reports with its keyboard open. */
export const phoneGrid = { cols: 49, rows: 21 };
/** `at` is the time in milliseconds at which the site shows the step. */
export const steps = [
  { at: 0, busy: busy(0, 6, 210), log: started },
  { at: 600, ask: question, log: started },
  { at: 4200, busy: busy(2, 7, 244), log: [...started, claude.tool('Bash', 'npm run check-links', ['Running…'], false)] },
  { at: 4900, busy: busy(3, 8, 262), log: checked },
  { at: 5900, log: ready },
  ...[...reply].map((_, index) => ({ at: 7200 + (index + 1) * 26, log: ready, input: reply.slice(0, index + 1) })),
];
/** A question has no text cursor. */
export const draw = (size, { at, ...view }) => claude(size, { mode: 'manual', ...view }) + (view.ask ? '\x1b[?25l' : '');
