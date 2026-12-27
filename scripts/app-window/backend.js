// @ts-nocheck: runs inside the app page, on objects the scenes fill in.
// Runs in the page before the app starts: a stand-in for Lomi's native side with one demo project.
// `window.demo` lets record.mjs drive terminals, Git and chats.
(() => {
  const root = '/Users/alex/Projects/release-workspace';
  const profile = { id: 'zsh', name: 'zsh', kind: 'zsh', program: '/bin/zsh', distro: null, home: '/Users/alex' };
  const callbacks = new Map(), listeners = new Map(), terminals = new Map(), queued = new Map(), indexes = new Map();
  let next = 0;
  const send = (channel, message) => { const index = indexes.get(channel.id) ?? 0; indexes.set(channel.id, index + 1); callbacks.get(channel.id)?.({ index, message }); };
  const encoder = new TextEncoder();
  const demo = window.demo = {
    root, contexts: {}, git: null, files: {}, diffs: {}, usage: [], threads: {}, missing: new Set(),
    session: null, starts: [], sizes: {},
    write(pane, text) { const terminal = terminals.get(pane); if (terminal) send(terminal.output, encoder.encode(text).buffer); else queued.set(pane, (queued.get(pane) ?? '') + text); },
    /** Another device sized the shared terminal. */
    resize(pane, size) { send(terminals.get(pane).output, size); },
    emit(event, payload) { for (const [id, listener] of listeners) if (listener.event === event) callbacks.get(listener.handler)?.({ event, id, payload }); },
    reply(text) { const { onEvent, assistant } = demo.answer; assistant.content += text; send(onEvent, { type: 'delta', messageId: 'reply', seq: ++demo.answer.seq, text }); },
    activity(activity) { send(demo.answer.onEvent, { type: 'activity', messageId: 'reply', activity }); demo.answer.assistant.activity = [...demo.answer.assistant.activity.filter(({ id }) => id !== activity.id), activity]; },
    finish() { const { onEvent, assistant } = demo.answer; demo.thread = { ...demo.thread, streaming: false }; Object.assign(assistant, { state: 'completed', stopReason: 'end_turn' }); demo.threads[demo.thread.threadId].snapshot.thread = demo.thread; send(onEvent, { type: 'final', thread: demo.thread, message: assistant }); },
  };
  const commands = {
    app_info: () => ({ directory: root, home: '/Users/alex', platform: 'macos', workspaceBackend: 'local', remoteClient: false, terminalRenderer: 'dom', profiles: [profile] }),
    desktop_runtime_info: () => ({ workspaceBackend: 'local', remoteClient: false }),
    load_onboarding_state: () => ({ done: true }),
    load_theme_preferences: () => ({ preferences: { version: 1, active: null, appearance: 'dark' }, theme: null, safeMode: false, revision: 1 }),
    list_plugins: () => ({ directory: '', entries: [], safeMode: false }),
    load_notifications: () => ({ revision: 1, items: [] }),
    auth_get_state: () => ({ revision: 1, status: 'signed-out', user: null, session: null, attempt: null, storage: null, message: null, remoteRevocationConfirmed: null }),
    load_session: () => demo.session,
    validate_directory: ({ path }) => path,
    resolve_project_entry: ({ path }) => path,
    start_terminal: ({ request, output }) => {
      const pane = demo.starts.shift() ?? request.id; // terminals start in layout order
      terminals.set(pane, { output, id: request.id }); demo.sizes[pane] = { cols: request.cols, rows: request.rows };
      setTimeout(() => { const text = queued.get(pane); if (text) { queued.delete(pane); demo.write(pane, text); } });
      return { cwd: request.cwd };
    },
    resize_terminal: ({ id, cols, rows }) => { for (const [pane, terminal] of terminals) if (terminal.id === id) demo.sizes[pane] = { cols, rows }; },
    terminal_contexts: () => Object.fromEntries([...terminals].map(([pane, terminal]) => [terminal.id, demo.contexts[pane] ?? { cwd: null, foregroundProgram: null, titleCli: null }])),
    inspect_cli_usage: ({ targets }) => ({ entries: targets.flatMap((target) => demo.usage.filter((entry) => entry.cli === target.process.cli).map(({ cli, ...entry }) => ({ accountKey: cli, status: 'ready', updatedAt: Date.now(), retryAt: null, message: null, source: null, ...entry, id: target.id, process: target.process }))) }),
    inspect_cli_integrations: ({ process }) => ({ cli: process.cli, features: [], issue: null }),
    external_files_pending: () => [],
    save_editor_file: () => '2',
    git_commit: ({ message }) => {
      demo.git.changes = demo.git.changes.filter((change) => change.index === ' '); demo.git.ahead++;
      demo.git.commits.unshift({ ...demo.git.commits[0], id: '8f3c1e9'.padEnd(40, '0'), shortId: '8f3c1e9', subject: message, authoredAt: new Date().toISOString() });
      return null;
    },
    agent_control_startup_state: () => null, update_environment: () => null, check_app_update: () => null, local_device_name: () => 'macbook-pro',
    check_cli_updates: () => [],
    installed_agent_clis: () => [],
    git_repositories: () => { const { commits, ...status } = demo.git; return { repositories: [{ root, ...status }], errors: [], limited: false }; },
    git_overview: () => {
      const { commits, ahead, branch, upstream } = demo.git;
      const at = (name, commit, more) => ({ name, id: commit.id, subject: commit.subject, committedAt: commit.authoredAt, upstream: null, gone: false, ahead: 0, behind: 0, current: false, ...more });
      return { head: commits[0].id, headMessage: commits[0].subject, headParents: [commits[1].id], branches: [at(branch, commits[0], { upstream, ahead, current: true })], remoteBranches: [at(upstream, commits[ahead])], tags: [], stashes: [], remotes: [{ name: 'origin', url: 'git@example.com:release-workspace.git' }], limited: false };
    },
    git_stage: ({ paths, staged, stage }) => { for (const change of demo.git.changes) if (!paths || paths.includes(change.path)) (staged ?? stage ?? true) ? (change.index = change.worktree, change.worktree = ' ') : (change.worktree = change.index, change.index = ' '); return null; },
    git_remotes: () => ['origin'],
    git_diff: ({ path }) => ({ patch: demo.diffs[path] ?? '', truncated: false, notice: null }),
    git_history: () => ({ commits: demo.git.commits, tips: [demo.git.commits[0].id], hasMore: false }),
    list_directory: ({ relative }) => {
      const base = relative && relative !== '.' ? `${relative}/` : ''; const seen = new Map();
      for (const file of Object.keys(demo.files)) if (file.startsWith(base)) { const [name, ...rest] = file.slice(base.length).split('/'); seen.set(name, rest.length > 0 || seen.get(name) || false); }
      return [...seen].map(([name, isDirectory]) => ({ name, relativePath: base + name, path: `${root}/${base}${name}`, isDirectory, isSymlink: false })).sort((a, b) => b.isDirectory - a.isDirectory || a.name.localeCompare(b.name));
    },
    resolve_editor_file: ({ relative }) => relative,
    read_editor_file: ({ relative }) => ({ path: `${root}/${relative}`, relative, content: demo.files[relative] ?? '', revision: '1', encoding: 'utf-8', readOnly: false }),
    local_web_servers: () => ['http://127.0.0.1:57107'],
    sync_browsers: ({ slots }) => slots.map((slot) => ({ id: slot.id, url: slot.url, title: demo.pageTitle ?? 'Browser', loading: false, error: '', download: '' })),
    workspace_favicon: () => null, workspace_origin_url: () => null, workspace_logo_read: () => null,
    stt_status: () => ({ available: false }),
    ai_chat_settings: () => demo.chatSettings,
    ai_providers_detect: () => demo.chatSettings,
    ai_cli_status: ({ cli }) => ({ cli, binaryPath: `/usr/local/bin/${cli}`, version: '2.1.330', signedIn: true, plan: 'Max', error: null }),
    ai_cli_models: () => [{ id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', efforts: ['low', 'medium', 'high'] }],
    ai_thread_snapshot: ({ threadId }) => demo.threads[threadId].snapshot,
    ai_thread_live: ({ threadId }) => demo.threads[threadId].live ?? null,
    ai_thread_attach: () => null,
    ai_threads_list: () => Object.values(demo.threads).map((thread) => thread.snapshot.thread),
    ai_thread_create: () => demo.thread, ai_thread_update: () => demo.thread,
    ai_thread_send: ({ request, onEvent }) => {
      const base = { instanceId: demo.thread.instanceId, model: demo.thread.model, streamSeq: 0, stopReason: null, error: null, createdMs: new Date().setHours(10, 42), attachments: [], activity: [], usage: null, changes: null };
      const user = { ...base, messageId: 'user', seq: 1, role: 'user', content: request.text ?? request.content ?? '', state: 'committed' };
      const assistant = { ...base, messageId: 'reply', seq: 2, role: 'assistant', content: '', state: 'streaming' };
      demo.thread = { ...demo.thread, title: user.content, streaming: true };
      demo.answer = { onEvent, seq: 0, assistant };
      demo.threads[demo.thread.threadId] = { snapshot: { thread: demo.thread, messages: [user, assistant] } };
      return { thread: demo.thread, user, assistant };
    },
    ai_threads_status: () => [],
    ai_thread_commands: () => [], ai_thread_files: () => [],
    ai_thread_messages_before: () => ({ messages: [], hasMore: false }),
  };
  window.isTauri = true;
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: (_, id) => listeners.delete(id) };
  window.__TAURI_INTERNALS__ = {
    metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main', windowLabel: 'main' } },
    transformCallback: (callback) => { callbacks.set(++next, callback); return next; },
    unregisterCallback: (id) => callbacks.delete(id),
    convertFileSrc: (path) => path,
    invoke: async (command, args = {}) => {
      if (command === 'plugin:event|listen') { listeners.set(++next, args); return next; }
      if (command === 'plugin:window|is_focused') return true;
      if (command === 'plugin:window|scale_factor') return devicePixelRatio;
      if (command.startsWith('plugin:')) return command.includes('|is_') ? false : null;
      if (commands[command]) return commands[command](args);
      demo.missing.add(command);
      return null;
    },
  };
})();
