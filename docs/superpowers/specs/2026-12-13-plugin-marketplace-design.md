# dev-needs as a Claude Code Plugin Marketplace — Design

**Date:** 2026-12-13
**Status:** Draft for review
**Replaces:** `2026-06-03-skills-monorepo-design.md` (GitLab npm packages, never finished)

---

## Goal

One catalog of AI tooling. Each project installs only the bundles it needs:
skills, plus MCP servers for databases (Oracle, PostgreSQL) and API work.
Claude Code users install through `/plugin`; users of other editors use the
`npx` installer.

## Problems with the current repo

1. **The installer only does skills.** It writes no MCP configuration, so it
   cannot add Oracle or Postgres access to a project.
2. **The CLI has bugs:**
   - `add` crashes.
   - `--dry-run` still copies files.
   - Status records are shared across scopes.
   - Uninstall fails on Windows paths.
   - It overwrites an editor's JSON settings when they don't parse.
   - It writes broken skill paths into the global `~/.claude/CLAUDE.md`.
3. **Content is split.** Oracle DB (117 guides), API design, Java, CI/CD and
   schema-migration skills live in `packages/skills-dev`, which the CLI cannot
   install.
4. **Three copies of the CLI.** Duplicated skills have drifted apart. CI never
   runs (GitLab placeholders, and a GitHub workflow in a sub-folder).
5. **Seven skills have no `description:`**, so Claude never loads them on its
   own.

## Decisions

| # | Decision |
|---|----------|
| D1 | The repo root is a **Claude Code marketplace** named `dev-needs` (`.claude-plugin/marketplace.json`). Each bundle is a plugin under `plugins/<name>/`. |
| D2 | **Plugins replace roles.** Bundles: `dev-core`, `support`, `productivity`, `platform-dev`, `oracle-db`, `postgres`, `api`. |
| D3 | `plugins/*/skills/*/SKILL.md` is the **single source of truth**. The CLI reads it at run time. No hand-kept registry. |
| D4 | Database plugins ship MCP servers in `plugins/<name>/.mcp.json`. They start automatically when the plugin is enabled. |
| D5 | **Oracle uses Oracle's SQLcl MCP server** (`sql -mcp`, SQLcl 25.2+, JRE 17 or 21). Connections are pre-saved by the user with `conn -save <name> -savepwd`. Restrict level defaults to 4 and is overridable through `SQLCL_RESTRICT`. |
| D6 | **PostgreSQL uses `crystaldba/postgres-mcp`** (MIT), pinned to `0.3.0` and run with `uvx`. The connection comes from the `DATABASE_URI` environment variable. `--access-mode` defaults to `restricted` (read-only plus time limit) and is overridable through `POSTGRES_MCP_ACCESS_MODE`. The reference `@modelcontextprotocol/server-postgres` is archived and is not used. |
| D7 | **No credentials in the repo**, ever. MCP configs reference `${VAR}` only. The docs require a read-only database user. |
| D8 | Per-project install is `claude plugin install <plugin>@dev-needs --scope project`, plus committing `.claude/settings.json`. The README gives an `extraKnownMarketplaces` snippet so teammates get the marketplace registered. |
| D9 | The `api` plugin ships the `api-design` skill only. An OpenAPI-to-MCP server is **deferred** until "API logic" is defined (open item O1). |
| D10 | **The `npx` CLI stays, for other editors.** It copies plugin skills to each editor's skills folder, optionally writes plugin MCP servers into the project's `.mcp.json`, and adds `doctor` and `cleanup-legacy` commands. It **never edits editor settings files** and never touches `CLAUDE.md`, except to remove the old block in `cleanup-legacy`. |
| D11 | The CLI records what it installed, per scope, in `<scope-base>/.dev-needs/state.json`. `remove` deletes only recorded paths. |
| D12 | Delete `dev-skills-cli/`, `packages/`, the stray root `cli.js` / `editors.js` / `patcher.js`, and `.gitlab-ci.yml`. CI moves to `.github/workflows/ci.yml` at the repo root. |
| D13 | The Oracle guides keep their upstream MIT `LICENSE` and attribution (Kris Rice, krisrice/oracle-db-skills) inside the plugin. |
| D14 | Node.js `>=22`, because `node --test` needs glob support. |

## Plugin catalog

| Plugin | Skills | MCP server |
|--------|--------|------------|
| `dev-core` | code-review, git-workflow, unit-testing, security-checklist, bug-triage, karpathy-guidelines | none |
| `support` | log-analysis, performance-triage, incident-response | none |
| `productivity` | caveman, grill-me, teaching | none |
| `platform-dev` | java-debugging, appserver-tuning, cicd-pipeline, schema-migration, security-patching | none |
| `oracle-db` | oracle-db (index plus 117 guides), oracle-exception | `sqlcl` |
| `postgres` | postgres (new: safe querying, explain, migrations) | `postgres` |
| `api` | api-design | none (O1) |

## Safety model for database access

- **Postgres:** restricted mode by default. Unrestricted mode must be chosen
  explicitly through an environment variable.
- **Oracle:** SQLcl restrict level 4 blocks host, file and script commands. It
  does **not** block DML or DDL through `run-sql`, so a read-only database user
  is mandatory and documented. SQLcl logs to `DBTOOLS$MCP_LOG` and tags
  `V$SESSION`.
- The README gives an optional `permissions.deny` snippet for the SQL tools:
  `run-sql` sends DML/DDL and `run-sqlcl` runs SQLcl commands, so both
  (`mcp__plugin_oracle-db_sqlcl__run-sql`, `...__run-sqlcl`) are listed.
  Denying `run-sql` leaves the server metadata-only; the read-only database
  user stays the real protection.
- `dev-needs doctor <plugin>` reports missing commands (`sql`, `uvx`) and unset
  required variables before Claude starts the server.

## Open items

- **O1:** What "API logic" means. It could be design guidance (done), calling
  your own APIs through an OpenAPI-to-MCP server, or something else.
- **O2:** Check on a real database whether SQLcl's `DBTOOLS$MCP_LOG` creation
  fails for a read-only user. If it does, document a separate logging grant.
- **O3:** Check each non-Claude editor's real skills folder. The current
  `.agents/skills` mapping is inherited and unverified.
- **O4:** Do the Claude Desktop `skillsDirectories` and Windsurf
  `cascade.skillsDirectories` keys exist? The CLI stops writing them either
  way (D10).
