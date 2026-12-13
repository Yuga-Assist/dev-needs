```
╭────────────────────────────────────────╮
│                                        │
│   ██████╗ ███████╗██╗   ██╗            │
│   ██╔══██╗██╔════╝██║   ██║            │
│   ██║  ██║█████╗  ██║   ██║            │
│   ██║  ██║██╔══╝  ╚██╗ ██╔╝            │
│   ██████╔╝███████╗ ╚████╔╝             │
│   ╚═════╝ ╚══════╝  ╚═══╝  Skills CLI  │
│   Dev AI Skills Installer              │
│                                        │
╰────────────────────────────────────────╯
```

<h1 align="center">dev-needs</h1>

<p align="center">A Claude Code plugin marketplace: developer, support and database skills, plus MCP servers for Oracle and PostgreSQL.</p>

<p align="center">
  <a href="https://github.com/Yuga-Assist/dev-needs"><img src="https://img.shields.io/badge/GitHub-Yuga--Assist%2Fdev--needs-blue?logo=github" alt="GitHub"></a>
  <a href="https://github.com/Yuga-Assist/dev-needs/actions/workflows/ci.yml"><img src="https://github.com/Yuga-Assist/dev-needs/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-2.0.0-blue.svg" alt="Version 2.0.0"></a>
  <a href="https://docs.claude.com/en/docs/claude-code/plugins"><img src="https://img.shields.io/badge/Claude%20Code-plugin%20marketplace-8A2BE2.svg" alt="Claude Code plugin marketplace"></a>
  <img src="https://img.shields.io/badge/plugins-7-orange.svg" alt="7 plugins">
  <img src="https://img.shields.io/badge/node-%3E%3D22-brightgreen" alt="Node.js">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#plugin-catalog">Plugins</a> ·
  <a href="#prerequisites">Prerequisites</a> ·
  <a href="#install-with-claude-code">Claude Code</a> ·
  <a href="#install-for-other-editors">Other editors</a> ·
  <a href="#safety-model">Safety</a> ·
  <a href="#troubleshooting">Troubleshooting</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

---

## Quick start

In Claude Code, from your project:

```
/plugin marketplace add Yuga-Assist/dev-needs
```

```bash
claude plugin install dev-core@dev-needs --scope project
```

Add `postgres@dev-needs` or `oracle-db@dev-needs` when the project talks to a database (see [Database setup](#database-setup)). Using Cursor, Windsurf or another editor? See [Install for other editors](#install-for-other-editors).

## What's new in 2.0.0

- **Plugins replace roles.** Pick bundles per project instead of a `dev` / `support` role.
- **Database MCP servers.** `oracle-db` ships Oracle's SQLcl MCP server; `postgres` ships postgres-mcp, read-only by default.
- **Rebuilt `npx` installer** with `doctor` and `cleanup-legacy`. It no longer edits editor settings files or `CLAUDE.md`.
- **Renamed or changed:** the `/teach` skill is now `/teaching`; `code-review` is the checklist version (the older gh-based PR-posting variant was not carried over).

Full list in [CHANGELOG.md](CHANGELOG.md). Upgrading from v1? See [Migrating from v1](#migrating-from-v1).

## What it is

`dev-needs` is one catalog of AI tooling. Each project installs only the bundles (plugins) it needs: skills, plus MCP servers for databases.

- **Claude Code users** install through the built-in `/plugin` system. The repo root is a marketplace named `dev-needs`.
- **Users of other editors** (Cursor, Windsurf, Aider, OpenAI) use the `npx` installer, which copies the same skills into the editor's skills folder.

Skills are plain markdown (`plugins/*/skills/*/SKILL.md`). That folder is the single source of truth for both paths.

## Plugin catalog

| Plugin | Skills | MCP server |
|--------|--------|------------|
| `dev-core` | code-review, git-workflow, unit-testing, security-checklist, bug-triage, karpathy-guidelines | none |
| `support` | log-analysis, performance-triage, incident-response | none |
| `productivity` | caveman, grill-me, teaching | none |
| `platform-dev` | java-debugging, appserver-tuning, cicd-pipeline, schema-migration, security-patching | none |
| `oracle-db` | oracle-db (index plus 148 guides), oracle-exception | `sqlcl` |
| `postgres` | postgres (safe querying, explain, migrations) | `postgres` |
| `api` | api-design | none (see O1) |

## Prerequisites

| Needed for | Requirement |
|------------|-------------|
| The `npx` CLI | Node.js 22 or later |
| Claude Code plugins | Claude Code |
| `oracle-db` | SQLcl 25.2 or later, a JRE 17 or 21, and Node.js (SQL guard) |
| `postgres` | `uv` / `uvx`, Python 3.12 or later, and Node.js (SQL guard) |

Install only what your plugins need. Windows (PowerShell) first, then macOS / Linux:

**Node.js 22+** (the `npx` CLI)

```powershell
winget install --id OpenJS.NodeJS.LTS -e
```

```bash
brew install node            # macOS; Linux: nvm install 22  (https://github.com/nvm-sh/nvm)
```

**Claude Code**

```powershell
irm https://claude.ai/install.ps1 | iex
```

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

**SQLcl 25.2+ and a JRE 17 or 21** (`oracle-db`)

Download SQLcl from [oracle.com](https://www.oracle.com/database/sqldeveloper/technologies/sqlcl/download/) and put its `bin` folder on your PATH (or set `SQLCL_PATH`). On macOS, `brew install sqlcl` also works.

```powershell
winget install --id Microsoft.OpenJDK.21 -e
```

```bash
brew install openjdk@21      # macOS; Linux: your distribution's openjdk-21-jre package
```

Check with `sql -V`.

**uv / uvx** (`postgres`; uv fetches Python 3.12 itself if needed)

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Then run `doctor` for each database plugin you use (see [Doctor](#doctor)).

## Install with Claude Code

Register the marketplace, then install the plugins a project needs:

```
/plugin marketplace add Yuga-Assist/dev-needs
```

```bash
claude plugin install dev-core@dev-needs --scope project
claude plugin install postgres@dev-needs --scope project
```

`--scope project` writes to `.claude/settings.json`. Commit that file so teammates get the same plugins.

### Teammate setup

To have Claude Code register the marketplace and enable plugins for everyone who opens the project, commit this in `.claude/settings.json` (the `postgres` entry is an example):

```json
{
  "extraKnownMarketplaces": {
    "dev-needs": {
      "source": { "source": "github", "repo": "Yuga-Assist/dev-needs" }
    }
  },
  "enabledPlugins": {
    "postgres@dev-needs": true
  }
}
```

## Install for other editors

```bash
# Browse plugins, skills and MCP servers
npx github:Yuga-Assist/dev-needs list

# Install into the current project
npx github:Yuga-Assist/dev-needs install dev-core support --editors cursor,windsurf

# Preview without writing anything
npx github:Yuga-Assist/dev-needs install dev-core --editors cursor --dry-run

# Also merge the plugins' MCP servers into ./.mcp.json (local scope only)
npx github:Yuga-Assist/dev-needs install postgres --editors claude-code --mcp
```

`--mcp` writes Claude Code's `.mcp.json` format (including `${VAR:-default}`, which Claude Code expands). Other editors read their own MCP config files; that is unverified (see O3/O4).

For local installs, add `.dev-needs/` to your `.gitignore`: the state file records absolute paths and is not portable between machines.

Without a terminal (CI, pipes) the CLI never prompts: pass plugin names, `--editors`, and `--yes` for `remove` and `cleanup-legacy`.

### Commands

| Command | Purpose |
|---------|---------|
| `list` | List plugins, skills and MCP servers |
| `install [plugins...]` | Install plugin skills into editors |
| `remove [plugins...]` | Remove installed plugins (only paths the CLI recorded) |
| `status` | Show installed plugins |
| `doctor <plugin>` | Check prerequisites for a plugin |
| `cleanup-legacy` | Remove the v1 `<!-- ms-skills -->` block from `~/.claude/CLAUDE.md` |

### Options

| Option | Applies to | Meaning |
|--------|-----------|---------|
| `--editors <ids>` | `install` | Comma-separated: `claude-code`, `cursor`, `windsurf`, `aider`, `openai` |
| `--scope <scope>` | `install`, `remove`, `status` | `local` (default, the current project) or `global` (your home directory) |
| `--mcp` | `install` | Merge MCP servers into `./.mcp.json` (local scope only) |
| `--force` | `install` | Replace existing skill folders that dev-needs did not install (default: skip them) |
| `--dry-run` | `install` | Show what would happen, write nothing |
| `--yes` | `remove`, `cleanup-legacy` | Skip the confirmation prompt |

### Where skills land

| Editor id | Skills folder |
|-----------|---------------|
| `claude-code` | `.claude/skills` |
| `cursor`, `windsurf`, `aider`, `openai` | `.agents/skills` (**unverified**, inherited from v1; see O3) |

Local scope is relative to the project; global scope is relative to your home directory. The CLI records what it installed per scope in `<scope-base>/.dev-needs/state.json`, and `remove` deletes only those paths. The CLI never edits editor settings files and never writes `CLAUDE.md` (except `cleanup-legacy`, which removes the old v1 block).

For tests only, the `DEV_NEEDS_HOME` environment variable overrides the home directory.

## Database setup

Each database plugin has its own setup guide:

- [`plugins/oracle-db/README.md`](plugins/oracle-db/README.md): SQLcl, saved connections, restrict level.
- [`plugins/postgres/README.md`](plugins/postgres/README.md): `uvx`, `DATABASE_URI`, read-only role.

## Safety model

- **No credentials in the repo.** MCP configs reference `${VAR}` only. Use a read-only database user.
- **Postgres:** the server runs in `restricted` mode by default (read-only plus a time limit). Unrestricted mode must be chosen explicitly through the `POSTGRES_MCP_ACCESS_MODE` environment variable. The server is pinned to `postgres-mcp==0.3.0`.
- **SQL guard:** both database plugins ship a `PreToolUse` hook that lets read-only SQL through and asks you before anything that may change the database (DML, DDL, grants, PL/SQL blocks, procedure calls, unrecognised statements). Set `DEV_NEEDS_SQL_GUARD=deny` to block writes instead, or `off` to disable it. It catches accidents, not a determined or prompt-injected model: the read-only database user (and Postgres restricted mode) remain the real controls. See the plugin READMEs for what it checks.
- **Oracle:** SQLcl restrict level 4 (override with `SQLCL_RESTRICT`) blocks host, file and script commands. It does **not** block DML or DDL through `run-sql`, so a read-only database user is mandatory. SQLcl logs to `DBTOOLS$MCP_LOG` and tags `V$SESSION`.
- **Optional deny rule.** `run-sql` is the tool that sends SQL (including DML and DDL) and `run-sqlcl` runs SQLcl commands. To block both, add a `permissions.deny` entry. Denying `run-sql` leaves the server metadata-only (`list-connections`, `connect`, `disconnect`). Even so, the read-only database user is the real protection, not the deny rule.

```json
{
  "permissions": {
    "deny": [
      "mcp__plugin_oracle-db_sqlcl__run-sql",
      "mcp__plugin_oracle-db_sqlcl__run-sqlcl"
    ]
  }
}
```

Put it in `.claude/settings.json` (committed) to apply to the whole team, or in `.claude/settings.local.json` (git-ignored) for yourself only.

## Doctor

`doctor` reports missing commands (`sql`, `uvx`) and unset required variables, so you find out before Claude starts the server:

```bash
npx github:Yuga-Assist/dev-needs doctor postgres
npx github:Yuga-Assist/dev-needs doctor oracle-db
```

Run it from the project folder. Doctor checks variables the way Claude Code sees them: your shell environment, then the `env` block of `.claude/settings.json`, then `.claude/settings.local.json` (later wins). An empty value counts as unset for required variables (those without a `:-default`). It exits 1 if any check fails.

## Migrating from v1

v1 wrote a "Dev Skills" block into `~/.claude/CLAUDE.md` with broken skill paths. Remove it:

```bash
npx github:Yuga-Assist/dev-needs cleanup-legacy
```

v1 skill folders in `~/.claude/skills` (`bug-triage`, `code-review`, and so on) can be deleted by hand or kept. Roles are gone; pick plugins instead, and v1's meta file (`~/.claude/.skills-meta.json`, or `~/.dev-needs/.skills-meta.json` in one variant) can be deleted. Do not delete `.dev-needs/state.json`: that is v2's live install state.

## Roadmap / open items

- **O1:** What "API logic" means. It could be design guidance (done), calling your own APIs through an OpenAPI-to-MCP server, or something else. The `api` plugin ships `api-design` only until this is settled.
- **O2:** Check on a real database whether SQLcl's `DBTOOLS$MCP_LOG` creation fails for a read-only user. If it does, document a separate logging grant.
- **O3:** Check each non-Claude editor's real skills folder. The `.agents/skills` mapping is inherited and unverified.
- **O4:** Do the Claude Desktop `skillsDirectories` and Windsurf `cascade.skillsDirectories` keys exist? The CLI no longer writes them either way.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Plugin installed but its skills or MCP server don't show up | Fully restart Claude Code, then check `/plugin` (Errors tab) and `/mcp` |
| `isn't installed here` in `/plugin` | The plugin is enabled in `.claude/settings.json` but not installed on this machine: run `claude plugin install <plugin>@dev-needs --scope project` |
| Postgres server fails to start | Run `doctor postgres`: usually `uvx` missing or `DATABASE_URI` not set |
| `INSERT` / `UPDATE` refused on Postgres | Expected: restricted mode. Use a development database and `POSTGRES_MCP_ACCESS_MODE=unrestricted` in your shell or `settings.local.json` only |
| Oracle server fails to start | Run `doctor oracle-db`: `sql` not on PATH (set `SQLCL_PATH`), or SQLcl older than 25.2 |
| Every SQL call is blocked with a hook error | The SQL guard runs with `node`: install Node.js and make sure it is on your `PATH` |
| Claude asks before a query you expected to be read-only | The SQL guard flagged it; the prompt says why. Approve it, or set `DEV_NEEDS_SQL_GUARD=off` in `.claude/settings.local.json` `env` if you don't want the guard |
| Oracle `list-connections` is empty | Save a connection first: `sql /nolog`, then `conn -save <name> -savepwd <user>@//<host>:1521/<service>` |
| `install` reports a skill as skipped | A folder with that name exists and wasn't installed by dev-needs. Rename yours or pass `--force` to replace it |
| `npx` asks questions in CI and fails | Pass plugin names, `--editors`, and `--yes`; the CLI never prompts without a terminal |
| Old "Dev Skills" block still in `~/.claude/CLAUDE.md` | `npx github:Yuga-Assist/dev-needs cleanup-legacy` |

## Contributing a skill or plugin

Layout:

```
.claude-plugin/marketplace.json     marketplace catalog (every source starts with ./)
plugins/<plugin>/
├── .claude-plugin/plugin.json      plugin manifest
├── .mcp.json                       optional MCP servers (${VAR} only)
├── README.md                       optional setup guide
└── skills/<skill>/SKILL.md         frontmatter: name (= folder name), description
cli/                                the npx installer
tests/                              node --test suites
```

A SKILL.md `description` must say what the skill does and when to use it, in at most 1024 characters. Add new plugins to `.claude-plugin/marketplace.json`. Then run:

```bash
npm ci
npm test
claude plugin validate . --strict
```

CI runs `npm ci` and `npm test` on Node 22.

Branches: open pull requests into `dev`; changes are promoted from `dev` to `main` by pull request. Claude Code and `npx github:` install from the default branch (`main`), so a change reaches users once it is on `main`.

## License

MIT, see [LICENSE](LICENSE).

Third-party notices:

- The Oracle guides in `plugins/oracle-db` are (c) Kris Rice, MIT, from krisrice/oracle-db-skills. See `plugins/oracle-db/LICENSE-oracle-db-skills`.
- [postgres-mcp](https://github.com/crystaldba/postgres-mcp) (crystaldba, MIT) is run through `uvx`; it is not bundled.
