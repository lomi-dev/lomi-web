# Desktop CLI compatibility

`CliCompatibility.astro` renders immediately after Features: a large terminal
prompt above fifteen tiles. The prompt types the chosen CLI's launch command and
moves through the tiles while the section is visible; pointing at, focusing or
clicking a tile holds it. A button pauses the cycle. Reduced motion removes the
typing and automatic cycling. Without JavaScript the prompt stays on the first
command. Marks are local SVGs, with no remote logo services.

`src/data/compatible-clis.ts` follows the desktop application's
`TitleCli::MCP_CLIENTS` catalog in `../lomi/src-tauri/src/cli_catalog.rs`.
Names match `../lomi/src/cli-agents.ts`, and each entry's `command` follows
`cli_launch.rs`. This is the same fifteen-client set
used by installed-agent discovery and automatic MCP configuration. It includes
Claude Code, Codex, Gemini CLI, GitHub Copilot CLI, Cursor CLI, OpenCode,
OpenClaw, Hermes Agent, Kilo Code CLI, Qwen Code, Kiro CLI, Mistral Vibe,
Kimi Code CLI, Grok Build and Antigravity CLI.

Pi remains in the desktop identity registry but is outside this discovery/MCP
set, so it is not advertised in this section.

The section copy says Lomi finds and starts installed CLIs on macOS and Linux,
and that on Windows you start them from a terminal pane. Workspace MCP control and
managed task/account capabilities have narrower platform and version scopes.
The section does not promise identical features or universal version support.
It follows Features when the CMS reorders sections and hides with Features.
No existing CMS schema, stored content, or migration changes are needed.

The [icon manifest](../public/cli/README.md) records all Iconify sources and
licenses. Monochrome marks follow the site's ink color; multicolor marks keep
their original colors. Each tile carries its brand name; it is shown visually for
the chosen tile.
