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
  <img src="https://img.shields.io/badge/node-%3E%3D22-brightgreen" alt="Node.js">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT">
</p>

---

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
| `oracle-db` | SQLcl 25.2 or later, and a JRE 17 or 21 |
| `postgres` | `uv` / `uvx`, and Python 3.12 or later |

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

## License

MIT, see [LICENSE](LICENSE).

Third-party notices:

- The Oracle guides in `plugins/oracle-db` are (c) Kris Rice, MIT, from krisrice/oracle-db-skills. See `plugins/oracle-db/LICENSE-oracle-db-skills`.
- [postgres-mcp](https://github.com/crystaldba/postgres-mcp) (crystaldba, MIT) is run through `uvx`; it is not bundled.
