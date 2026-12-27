import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-sqlite'

// The homepage no longer has a roadmap. Drop the sentence about it where the published answer is still the old default.
const after = 'Open an issue on GitHub with the steps to reproduce a problem, or propose an improvement there. You can also inspect the source and submit a pull request.'
const before = `${after} The roadmap lists proposed priorities, which may change.`

async function migrate({ payload, req }: MigrateUpArgs, from: string, to: string) {
  const published = await payload.findGlobal({ slug: 'landing', draft: false, depth: 0, req }) as any
  if (published._status !== 'published') return // A new database is seeded with the current defaults.
  const item = published.faq?.items?.find(({ answer }: { answer: string }) => answer === from)
  if (!item) return
  item.answer = to
  await payload.updateGlobal({ slug: 'landing', data: { ...published, _status: 'published' }, draft: false, depth: 0, req })
}

export const up = (args: MigrateUpArgs) => migrate(args, before, after)
export const down = (args: MigrateDownArgs) => migrate(args as MigrateUpArgs, after, before)
