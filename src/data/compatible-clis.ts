// Matches the desktop app's TitleCli::MCP_CLIENTS catalog, cliNames labels and cli_launch.rs commands.
// Keep this factual list in code rather than adding unverified CMS entries.
export const compatibleClis = [
  { id: 'claude', name: 'Claude Code', command: 'claude', monochrome: false },
  { id: 'codex', name: 'Codex', command: 'codex', monochrome: true },
  { id: 'gemini', name: 'Gemini CLI', command: 'gemini', monochrome: false },
  { id: 'copilot', name: 'GitHub Copilot CLI', command: 'copilot', monochrome: true },
  { id: 'cursor', name: 'Cursor CLI', command: 'cursor-agent', monochrome: true },
  { id: 'opencode', name: 'OpenCode', command: 'opencode', monochrome: true },
  { id: 'openclaw', name: 'OpenClaw', command: 'openclaw tui', monochrome: false },
  { id: 'hermes', name: 'Hermes Agent', command: 'hermes', monochrome: true },
  { id: 'kilo', name: 'Kilo Code CLI', command: 'kilo', monochrome: true },
  { id: 'qwen', name: 'Qwen Code', command: 'qwen', monochrome: false },
  { id: 'kiro', name: 'Kiro CLI', command: 'kiro-cli chat', monochrome: true },
  { id: 'vibe', name: 'Mistral Vibe', command: 'vibe', monochrome: false },
  { id: 'kimi', name: 'Kimi Code CLI', command: 'kimi', monochrome: true },
  { id: 'grok', name: 'Grok Build', command: 'grok', monochrome: true },
  { id: 'agy', name: 'Antigravity CLI', command: 'agy', monochrome: false },
] as const;
