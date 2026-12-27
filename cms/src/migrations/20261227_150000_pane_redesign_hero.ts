import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'

// New default hero, page title and local-data copy, and the black palette. Update published
// values only where they still hold the old default.
const changes = [
  { path: ['seo', 'title'], before: 'Lomi | Build side by side with your AI coding agents', after: 'Lomi | Run your coding agents side by side' },
  { path: ['hero', 'title'], before: 'Build side by side.', after: 'Run your coding agents side by side.' },
  { path: ['hero', 'description'], before: 'Terminals, editor, Git and your AI agents in one native window.', after: 'Lomi is a free, open-source desktop workspace for macOS, Windows and Linux. Claude Code, Codex and other CLIs run next to your editor, browser preview and Git.' },
  { path: ['principles', 'items', 0, 'description'], before: 'Your projects stay on your computer. AI providers only get what you send them.', after: 'Your projects stay on your computer. AI providers get what your sessions send them.' },
  { path: ['site', 'theme', 'ink'], before: '#f7f7f9', after: '#f5f5f5' },
  { path: ['site', 'theme', 'background'], before: '#0e0e11', after: '#000000' },
  { path: ['site', 'theme', 'paper'], before: '#18181c', after: '#0c0c0c' },
  { path: ['site', 'theme', 'muted'], before: '#9696a2', after: '#8f8f8f' },
  { path: ['site', 'theme', 'line'], before: '#27272d', after: '#1e1e1e' },
  { path: ['site', 'theme', 'dark'], before: '#18181c', after: '#000000' },
  { path: ['site', 'theme', 'darkText'], before: '#f7f7f9', after: '#f5f5f5' },
]

async function migrate({ payload, req }: MigrateUpArgs, direction: 'up' | 'down') {
  const [from, to] = direction === 'up' ? ['before', 'after'] as const : ['after', 'before'] as const
  const published = await payload.findGlobal({ slug: 'landing', draft: false, depth: 0, req }) as any
  if (published._status !== 'published') return // A new database is seeded with the current defaults.
  const parent = (path: (string | number)[]) => path.slice(0, -1).reduce((node, key) => node?.[key], published)
  const due = changes.filter(({ path, ...copy }) => parent(path)?.[path.at(-1)!] === copy[from])
  if (!due.length) return
  for (const { path, ...copy } of due) parent(path)[path.at(-1)!] = copy[to]
  await payload.updateGlobal({ slug: 'landing', data: { ...published, _status: 'published' }, draft: false, depth: 0, req })
  payload.logger.info(`Pane redesign hero migration (${direction}): updated ${due.length} fields.`)
}

export const up = (args: MigrateUpArgs) => migrate(args, 'up')
export const down = (args: MigrateDownArgs) => migrate(args as MigrateUpArgs, 'down')
