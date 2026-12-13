# Changelog

## Unreleased

### Added

- SQL guard: the `oracle-db` and `postgres` plugins (now 1.1.0) ship a `PreToolUse` hook that lets read-only SQL through and asks before SQL that may change the database. `DEV_NEEDS_SQL_GUARD=deny` blocks writes instead; `off` disables it. The database plugins now need Node.js on `PATH`.

## 2.0.0

### Added

- Claude Code plugin marketplace `dev-needs` (`.claude-plugin/marketplace.json`) with seven plugins: `dev-core`, `support`, `productivity`, `platform-dev`, `api`, `oracle-db`, `postgres`.
- `oracle-db` plugin: index plus 148 guides, `oracle-exception`, and Oracle's SQLcl MCP server (restrict level 4 by default).
- `postgres` plugin: `postgres` skill and the pinned `postgres-mcp==0.3.0` server, restricted (read-only) by default.
- CLI commands `doctor <plugin>` and `cleanup-legacy`; `install --mcp` merges plugin MCP servers into `./.mcp.json`.
- Per-scope install state in `<scope-base>/.dev-needs/state.json`; `remove` deletes only recorded paths.
- GitHub Actions CI (`npm ci` and `npm test` on Node 22).

### Changed

- CLI rewritten under `cli/`; it reads skills from `plugins/*/skills/*/SKILL.md` at run time.
- Node.js `>=22` required.
- The `teach` skill was renamed `teaching`.
- The older `gh`-based PR-posting `code-review` variant was not carried over; the checklist `code-review` skill was kept.
- `install` skips existing skill folders it did not install (use `--force`); `remove` only deletes skill folders directly under a skills directory; `doctor` also reads `env` from `.claude/settings.json` and `.claude/settings.local.json`; prompts fail with a clear message when there is no terminal.
- Seven skills gained a `description`, so Claude can load them on its own.

### Removed (breaking)

- Roles (`--role dev|support|all`); pick plugins instead.
- v1's meta files (`~/.claude/.skills-meta.json`, `~/.dev-needs/.skills-meta.json`) and the `update`, `add`, `editors` and `which` commands.
- Editor settings patching and `CLAUDE.md` writing; the CLI only copies skills (and optionally writes `.mcp.json`).
- Legacy code: `dev-skills-cli/`, `packages/`, root `cli.js`, `editors.js`, `patcher.js`, `.npmrc.example`, and the 2026-06-03 monorepo spec and plan.

### Migrating

Run `npx github:Yuga-Assist/dev-needs cleanup-legacy` to remove the v1 block from `~/.claude/CLAUDE.md`.
