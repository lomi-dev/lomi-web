// The demo project shown in every recording.
import { createHash } from 'node:crypto';
export const root = '/Users/alex/Projects/release-workspace';
const filter = `import { byTitle, matches, type Task } from "./tasks";

export function filterTasks(
  tasks: Task[],
  query: string,
  status: Task["status"] | "all" = "all",
) {
  const text = query.trim().toLocaleLowerCase();
  const all = status === "all";

  return tasks
    .filter((t) => matches(t, text))
    .filter((t) => all || t.status === status)
    .sort(byTitle);
}
`;
export const files = {
  'dashboard/app.mjs': '', 'dashboard/index.html': `<!doctype html>
<html lang="en">
<title>Release workspace</title>
<header>
  <div class="brand">Release workspace</div>
  <nav>Projects / Launch / Issues</nav>
</header>
<main>
  <div class="eyebrow">SPRINT 24</div>
  <h1>Issue reviews ready to ship</h1>
  <p class="lead">Keep the release moving.</p>
</main>
</html>
`, 'scripts/serve.mjs': '',
  'src/filterTasks.ts': filter, 'src/tasks.ts': '',
  'tests/filterTasks.test.mjs': '', 'package.json': '{}\n', 'README.md': '# Release workspace\n',
};
export const diffs = {
  'src/filterTasks.ts': `diff --git a/src/filterTasks.ts b/src/filterTasks.ts
--- a/src/filterTasks.ts
+++ b/src/filterTasks.ts
@@ -1,6 +1,15 @@
-import { matches, type Task } from "./tasks";
+import { byTitle, matches, type Task } from "./tasks";
 
-export function filterTasks(tasks: Task[], query: string) {
+export function filterTasks(
+  tasks: Task[],
+  query: string,
+  status: Task["status"] | "all" = "all",
+) {
   const text = query.trim().toLocaleLowerCase();
-  return tasks.filter((t) => matches(t, text));
+  const all = status === "all";
+
+  return tasks
+    .filter((t) => matches(t, text))
+    .filter((t) => all || t.status === status)
+    .sort(byTitle);
 }
`,
};

const hour = 3_600_000;
const commits = [['Sort tasks by title', 2], ['Add the review queue', 5], ['Keep filters when tabs change', 26], ['Serve the dashboard locally', 29], ['Match titles without case', 51], ['Add task fixtures', 74], ['Set up the release workspace', 98]]
  .map(([subject, hours]) => ({ subject, id: createHash('sha1').update(subject).digest('hex'), hours }))
  .map(({ subject, id, hours }) => ({ id, shortId: id.slice(0, 7), subject, authorName: 'Alex Morgan', authoredAt: new Date(Date.now() - hours * hour).toISOString() }));
/** The repository as the app's Git commands report it. */
export const git = (changes = []) => ({ branch: 'main', upstream: 'origin/main', ahead: 0, behind: 0, detached: false, operation: null, changes, commits });

export const terminal = (id, cwd = root) => ({ type: 'terminal', id, cwd });
export const split = (id, axis, ratio, first, second) => ({ type: 'split', id, axis, ratio, first, second });
export const tab = (id, title, layout, first) => ({ type: 'terminal', id, title: 'Terminal', ...(title ? { customTitle: title } : {}), profileId: 'zsh', activePaneId: first ?? layout.id, layout });
export const file = (id, relative) => ({ type: 'file', id, title: relative.split('/').at(-1), root, relative });
export const workspace = (id, name, tabs, active = tabs[0].id) => ({ id, name, activeTabId: active, tabs });
export const session = (workspaces, { left = null, right = null, width = 250, rightWidth = 250, active = workspaces[0].id } = {}) => ({
  version: 6, activeProjectId: 'project', projects: [{ id: 'project', path: root, activeWorkspaceId: active, workspaces }],
  sidebar: left, sidebarWidth: width, rightSidebar: right, rightSidebarWidth: rightWidth,
  sidebarSides: { files: 'left', git: right === 'git' ? 'right' : 'left', workspaces: 'left' }, terminalOverviewSide: 'left',
});

// The project's own page, as the app's browser panel shows it. The panel is a native web view, so the page is not in the app's DOM.
const card = 'padding:20px;border:1px solid #e4e6df;border-radius:14px;background:#fff';
const fact = (name, value) => `<div><div style="color:#6b6f66;font-size:10px">${name}</div><b style="font-size:11px;font-weight:650">${value}</b></div>`;
export const page = `<div style="height:100%;overflow:hidden;background:linear-gradient(160deg,#fff 30%,#eef2e9);color:#16181a;font:12px/1.5 'Mona Sans',sans-serif">
<div style="display:flex;align-items:center;gap:9px;padding:13px 20px;border-bottom:1px solid #eceee8;background:#fff"><span style="display:grid;place-items:center;width:18px;height:18px;border-radius:5px;background:#c9f24a;font-size:10px;font-weight:700">L</span><b style="font-size:13px">Release workspace</b></div>
<div style="padding:26px 24px"><div style="color:#4d5148;font-size:9.5px;font-weight:650;letter-spacing:.13em">SPRINT 24 · PRODUCT ENGINEERING</div>
<div style="margin:8px 0 4px;font-size:24px;font-weight:720;line-height:1.2;letter-spacing:-.02em">Issue reviews ready to ship</div>
<div style="color:#4d5148">Keep the release moving with a focused review queue.</div>
<div style="${card};margin-top:22px"><div style="display:flex;justify-content:space-between;align-items:center;color:#6b6f66;font-size:10.5px">LOMI-247 · opened 2 hours ago<span style="padding:3px 8px;border-radius:7px;background:#ecf8c8;color:#2c3a08;font-weight:600">Ready for review</span></div>
<div style="margin:10px 0 12px;font-size:16px;font-weight:680;line-height:1.35">Restore workspace context after switching tabs</div>
<div style="color:#33372f">Preserve the active project and terminal context while moving between a file edit and the release workspace.</div>
<div style="display:flex;gap:26px;margin:16px 0">${fact('Owner', 'Alex Morgan')}${fact('Checks', '6 passed')}</div>
<span style="display:inline-block;padding:7px 13px;border-radius:7px;background:#d3f55f;font-size:11px;font-weight:600">Queue for review</span></div></div></div>`;
