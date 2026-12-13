# dev-needs Plugin Marketplace Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn dev-needs into a Claude Code plugin marketplace with 7 bundles. Each project installs only what it needs (skills, plus Oracle and Postgres MCP servers). The `npx` installer is rebuilt for other editors.

**Architecture:** The repo root holds `.claude-plugin/marketplace.json`, and each bundle is `plugins/<name>/`, with `.claude-plugin/plugin.json`, `skills/<skill>/SKILL.md` and, for database plugins, `.mcp.json`. The CLI (`cli/`) reads that same tree at run time (`loadCatalog`), so there is no second registry. CLI install state is recorded per scope, and `remove` deletes only recorded paths.

**Tech Stack:** Node.js ≥ 22 (ES modules, `node:test`), commander, enquirer, chalk. Claude Code plugin and marketplace format. SQLcl MCP. `uvx postgres-mcp==0.3.0`.

**Spec:** `docs/superpowers/specs/2026-12-13-plugin-marketplace-design.md`

## Global Constraints

- Marketplace name `dev-needs`. Plugin names, exactly: `dev-core`, `support`, `productivity`, `platform-dev`, `oracle-db`, `postgres`, `api`.
- Every `source` in marketplace.json starts with `./`, and none contains `..`.
- Every SKILL.md has frontmatter `name` (equal to its folder name) and a non-empty `description` of at most 1024 characters that says what the skill does and when to use it.
- No credential, password or connection string with a user and password anywhere in the repo. MCP configs use `${VAR}` / `${VAR:-default}` only.
- Postgres server: `"command": "uvx"`, `"args": ["postgres-mcp==0.3.0", "--access-mode=${POSTGRES_MCP_ACCESS_MODE:-restricted}"]`, `"env": {"DATABASE_URI": "${DATABASE_URI}"}`.
- Oracle server: `"command": "${SQLCL_PATH:-sql}"`, `"args": ["-R", "${SQLCL_RESTRICT:-4}", "-mcp"]`.
- `engines.node` is `">=22"`. The test script is `node --test "tests/**/*.test.js"`.
- The CLI never writes editor settings files and never writes `CLAUDE.md`. The only exception is `cleanup-legacy`, which removes the `<!-- ms-skills -->`…`<!-- /ms-skills -->` block.
- Work on branch `feat/plugin-marketplace` cut from `origin/dev`. Open the PR into `dev`. Never commit to `main`.

## Review Focus

1. **A database command is missing** (`sql` or `uvx` not on PATH). `dev-needs doctor <plugin>` names the missing command and how to install it, and exits 1. Covered in Task 6.
2. **`DATABASE_URI` is unset.** Claude would pass the literal `${DATABASE_URI}`. `doctor` must report "DATABASE_URI is not set". Covered in Task 6.
3. **Windows paths.** `remove` must delete paths recorded with backslashes. State compares with `path.resolve`, never with substring matches. Covered in Task 5.
4. **A project's existing `.mcp.json` is invalid JSON.** `--mcp` must stop with an error and leave the file byte-for-byte unchanged. It must never reset the file to `{}`. Covered in Task 5.
5. **Re-install and partial remove.** Installing twice is idempotent, and removing one plugin leaves the others' files and state intact. Covered in Task 5.

---

## Phase 1: Marketplace and skill plugins (shippable on its own)

### Task 1: Repository checks (tests first)

**Files:**
- Create: `tests/marketplace.test.js`, `tests/skills.test.js`, `tests/mcp.test.js`, `tests/helpers/frontmatter.js`
- Modify: `package.json` (scripts, engines)

**Interfaces:**
- Produces: `parseFrontmatter(text: string) -> { data: Record<string,string>, body: string }` in `tests/helpers/frontmatter.js`. Task 5 moves it to `cli/lib/frontmatter.js` and the tests then import it from there.

- [ ] **Step 1: Write the tests.**
  - `marketplace.test.js`:
    - marketplace.json parses, with `name === "dev-needs"`, `owner.name` non-empty, and 7 plugins with exactly the names in Global Constraints.
    - Each `source` starts with `./`, has no `..`, and points at a folder containing `.claude-plugin/plugin.json` whose `name` equals the entry name and whose `version` equals the entry version.
    - Every folder under `plugins/` is listed.
  - `skills.test.js`:
    - Each plugin has at least one `skills/*/SKILL.md`.
    - Each frontmatter has `name === folder name` and a description that is non-empty and at most 1024 characters.
    - No two plugins define the same skill name.
  - `mcp.test.js`:
    - Each `plugins/*/.mcp.json` parses and has an `mcpServers` object.
    - No string in it matches `/:\/\/[^\s:@\/]+:[^\s@\/]+@/` (user and password in a URI).
    - The `postgres` and `oracle-db` server entries equal the exact values in Global Constraints.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (no marketplace.json yet).
- [ ] **Step 3:** In `package.json`, set `"engines": {"node": ">=22"}` and `"test": "node --test \"tests/**/*.test.js\""`, and remove `workspaces`.
- [ ] **Step 4: Commit** with `test: add marketplace, skill and MCP config checks`.

### Task 2: Marketplace and the five skill-only plugins

**Files:**
- Create: `.claude-plugin/marketplace.json`, `plugins/{dev-core,support,productivity,platform-dev,api}/.claude-plugin/plugin.json`
- Create: `plugins/<plugin>/skills/<skill>/SKILL.md` (moved; see the mapping)
- Test: tests from Task 1

**Mapping (source to destination).** Where a skill exists in both trees, take the copy with the newer last commit, using `git log -1 --format=%cI -- <path>`:

| Destination | Source |
|---|---|
| `dev-core/skills/{code-review,git-workflow,unit-testing,security-checklist,karpathy-guidelines}` | newer of `dev-skills-cli/skills/dev/<id>` and `packages/skills-dev/skills/<id>` |
| `dev-core/skills/bug-triage` | `dev-skills-cli/skills/dev/bug-triage` |
| `support/skills/{log-analysis,performance-triage}` | newer of `dev-skills-cli/skills/support/<id>` and `packages/skills-support/skills/<id>` |
| `support/skills/incident-response` | `dev-skills-cli/skills/support/incident-response` |
| `productivity/skills/{caveman,grill-me,teaching}` | `dev-skills-cli/skills/shared/<id>` (teaching keeps its 4 `*-FORMAT.md` files) |
| `platform-dev/skills/{java-debugging,appserver-tuning,cicd-pipeline,schema-migration,security-patching}` | `packages/skills-dev/skills/<id>` |
| `api/skills/api-design` | `packages/skills-dev/skills/api-design` |

- [ ] **Step 1:** Use `git mv` for each mapping, so history is kept.
- [ ] **Step 2: Rewrite each SKILL.md frontmatter** to `name: <folder>` and a `description:` that says what the skill does and when to use it. Fold the old `Triggers:` line into the description, and drop the `id`, `version`, `role` and `category` keys.
  - Narrow these triggers: unit-testing must not fire on the bare word "test", and teaching must not fire on the bare word "explain".
- [ ] **Step 3: Write each `plugin.json`:** `name`, `version: "1.0.0"`, `description`, and `author: {"name": "Yuga-Assist"}`.
- [ ] **Step 4: Write `marketplace.json`:**
  - `name: "dev-needs"` and `owner: {"name": "Yuga-Assist"}`.
  - One entry per plugin with `source: "./plugins/<name>"`, `version` and `description`.
  - All 7 entries. The `oracle-db` and `postgres` folders come in Task 3, so their tests stay red until then.
- [ ] **Step 5:** Run `npm test`. Expected: the skill-only plugin tests pass. The oracle-db and postgres entries still fail.
- [ ] **Step 6:** Run `claude plugin validate . --strict`. Expected: `Validation passed`.
- [ ] **Step 7: Commit** with `feat: add dev-needs marketplace and skill plugins`.

### Task 3: Database plugins (oracle-db, postgres)

**Files:**
- Create: `plugins/oracle-db/.claude-plugin/plugin.json`, `plugins/oracle-db/.mcp.json`, `plugins/oracle-db/skills/oracle-db/SKILL.md`, `plugins/oracle-db/skills/oracle-db/guides/**` (moved), `plugins/oracle-db/skills/oracle-exception/SKILL.md` (moved), `plugins/oracle-db/LICENSE-oracle-db-skills` (upstream MIT), `plugins/oracle-db/README.md`
- Create: `plugins/postgres/.claude-plugin/plugin.json`, `plugins/postgres/.mcp.json`, `plugins/postgres/skills/postgres/SKILL.md`, `plugins/postgres/README.md`
- Test: `tests/mcp.test.js`, `tests/skills.test.js`

- [ ] **Step 1: Move the Oracle guides.** `git mv packages/skills-dev/skills/oracle-db-skills/skills/<category>` to `plugins/oracle-db/skills/oracle-db/guides/<category>` for every category folder. Move the upstream `LICENSE` to `plugins/oracle-db/LICENSE-oracle-db-skills`. Drop the upstream `AGENTS.md`, `CLAUDE.md`, `GUIDELINES.md`, `.gitkeep` and `scripts/`. Write `plugins/oracle-db/.claude-plugin/plugin.json` and `plugins/postgres/.claude-plugin/plugin.json` as in Task 2 Step 3.
- [ ] **Step 2: Write `skills/oracle-db/SKILL.md`.**
  - Frontmatter `name: oracle-db` and a description covering Oracle SQL, PL/SQL, tuning, security, ORDS, SQLcl and migrations.
  - The body is an index table: category, guide file (relative link `guides/<cat>/<file>.md`), one-line topic.
  - Include an attribution line for krisrice/oracle-db-skills (MIT).
- [ ] **Step 3: Write `plugins/oracle-db/.mcp.json`:** `{"mcpServers": {"sqlcl": {"command": "${SQLCL_PATH:-sql}", "args": ["-R", "${SQLCL_RESTRICT:-4}", "-mcp"]}}}`.
- [ ] **Step 4: Write `plugins/oracle-db/README.md`** with these sections:
  - Prerequisites: SQLcl 25.2+ and JRE 17/21, with `sql -V` to check.
  - Save a connection: `sql /nolog`, then `conn -save <name> -savepwd <user>@//host:1521/service`. Write it **without** an inline password, so SQLcl prompts for it.
  - **Read-only database user is mandatory**: restrict level 4 does not block DML or DDL through `run-sql`.
  - Restrict levels table (0–4).
  - Variables: `SQLCL_PATH`, `SQLCL_RESTRICT`, `TNS_ADMIN`.
  - Audit: `DBTOOLS$MCP_LOG` and `V$SESSION.MODULE/ACTION`.
  - Optional `permissions.deny` snippet: `mcp__plugin_oracle-db_sqlcl__run-sqlcl`.
  - Open item O2.
- [ ] **Step 5: Write `plugins/postgres/.mcp.json`** with the exact server entry from Global Constraints, under the key `postgres`.
- [ ] **Step 6: Write `skills/postgres/SKILL.md`** (new content).
  - Frontmatter `name: postgres`, description "PostgreSQL querying, EXPLAIN analysis, indexing and safe migrations; use with the postgres MCP server".
  - Sections:
    - Read before you write: `list_schemas`, `get_object_details`.
    - Use `explain_query` before heavy queries.
    - Never run DDL or DML in restricted mode; ask the user to switch mode.
    - Migration checklist: transactional DDL, `CREATE INDEX CONCURRENTLY`, lock timeouts.
    - Health: `analyze_db_health`, `get_top_queries`.
- [ ] **Step 7: Write `plugins/postgres/README.md`** with these sections:
  - Prerequisites: `uv` / `uvx` and Python 3.12+.
  - `DATABASE_URI`: set it in the shell or in `.claude/settings.local.json` `env`, never in a committed file.
  - Read-only role SQL example: `CREATE ROLE ai_ro LOGIN; GRANT pg_read_all_data TO ai_ro;`.
  - Access modes, with `POSTGRES_MCP_ACCESS_MODE=unrestricted` for development databases only.
  - The 9 tool names.
  - Optional `permissions.deny` snippet: `mcp__plugin_postgres_postgres__execute_sql`.
- [ ] **Step 8:** Move `packages/skills-dev/skills/oracle-exception` to `plugins/oracle-db/skills/oracle-exception` and fix its frontmatter as in Task 2 Step 2.
- [ ] **Step 9:** Run `npm test`. Expected: all Task 1 tests PASS.
- [ ] **Step 10:** Run `claude plugin validate plugins/oracle-db --strict` and `claude plugin validate plugins/postgres --strict`. Expected: `Validation passed`.
- [ ] **Step 11: Commit** with `feat: add oracle-db and postgres plugins with MCP servers`.

### Task 4: Root CI

**Files:**
- Create: `.github/workflows/ci.yml`
- Delete: `.gitlab-ci.yml`, `dev-skills-cli/.github/workflows/publish.yml`

- [ ] **Step 1: Write `ci.yml`.** Trigger on `pull_request` and on `push` to `dev`, `uat` and `main`. Steps: `actions/checkout@v4`, then `actions/setup-node@v4` with `node-version: 22`, then `npm ci`, then `npm test`. Set `permissions: contents: read`.
- [ ] **Step 2: Commit** with `ci: run repository checks on GitHub Actions`.

---

## Phase 2: CLI for other editors

### Task 5: Catalog, install, state and project MCP

**Files:**
- Create: `cli/bin/cli.js`, `cli/lib/frontmatter.js` (moved from `tests/helpers`), `cli/lib/catalog.js`, `cli/lib/targets.js`, `cli/lib/install.js`, `cli/lib/mcp.js`
- Test: `tests/cli/catalog.test.js`, `tests/cli/install.test.js`, `tests/cli/mcp.test.js`
- Modify: `package.json` (`bin: {"dev-needs": "cli/bin/cli.js"}`)

**Interfaces (Produces):**
- `loadCatalog(rootDir: string) -> Plugin[]`, where `Plugin = { name, version, description, dir, skills: {name, description, dir}[], mcpServers: Record<string, object> | null }`
- `skillsDirFor(editorId: "claude-code"|"cursor"|"windsurf"|"aider"|"openai", scope: "local"|"global", ctx: {home, cwd}) -> string`. claude-code maps to `.claude/skills`, all others to `.agents/skills` (open item O3), under `cwd` (local) or `home` (global).
- `statePath(scope, ctx) -> string`: `<cwd or home>/.dev-needs/state.json`
- `installPlugins(plugins: Plugin[], opts: {editors: string[], scope, ctx, dryRun?: boolean}) -> {plugin, editor, dest, status: "installed"|"updated"|"planned"}[]`
- `removePlugins(names: string[] | "all", opts: {scope, ctx}) -> string[]` (the paths it removed)
- `mergeProjectMcp(plugins: Plugin[], opts: {cwd, dryRun?}) -> {path, added: string[], skipped: string[]}`. Throws `Error("<path> is not valid JSON; not modified")` when the existing file does not parse.

- [ ] **Step 1: Write the failing tests.** All of them run against a temp `home` and `cwd` made with `fs.mkdtempSync`:
  - `loadCatalog` on the repo root returns the 7 plugins. `oracle-db.mcpServers.sqlcl.args` deep-equals `["-R","${SQLCL_RESTRICT:-4}","-mcp"]`.
  - `installPlugins([dev-core], {editors:["claude-code"], scope:"local"})` creates `<cwd>/.claude/skills/code-review/SKILL.md` and records it in state. Running it twice returns `updated` and the state has no duplicate entries.
  - `dryRun:true` creates no files and no state file, and returns `planned`.
  - `removePlugins(["dev-core"])` deletes only the dev-core skill folders. A `support` install in the same scope survives, and a user's own `<cwd>/.claude/skills/mine/` survives.
  - Remove works when the recorded paths use backslashes (build them with `path.win32.join` in the test, and compare with `path.resolve`).
  - `mergeProjectMcp([postgres])` with no `.mcp.json` writes `{"mcpServers":{"postgres":{...}}}`.
  - With an existing server named `postgres`, the name is added to `skipped` and the existing entry is left unchanged.
  - With invalid JSON, the call throws and the file bytes are unchanged.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement the modules with the signatures above. The only filesystem writes allowed are: skill folders under `skillsDirFor`, the state file, and `.mcp.json` in `mergeProjectMcp`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** with `feat(cli): catalog-driven install with per-scope state and project MCP merge`.

### Task 6: doctor, cleanup-legacy, and CLI commands

**Files:**
- Create: `cli/lib/doctor.js`, `cli/lib/legacy.js`
- Modify: `cli/bin/cli.js`
- Test: `tests/cli/doctor.test.js`, `tests/cli/legacy.test.js`

**Interfaces:**
- Consumes: `loadCatalog`, `installPlugins`, `removePlugins`, `mergeProjectMcp`, `skillsDirFor` (Task 5).
- Produces:
  - `checkPlugin(plugin: Plugin, deps: {env: Record<string,string|undefined>, which: (cmd) => string|null}) -> {check: string, ok: boolean, fix?: string}[]`
    - For each MCP server, the command (after `${VAR:-default}` expansion against `env`) must resolve through `which`.
    - Each `${VAR}` without a default must be set in `env`.
  - `removeLegacyBlock(text: string) -> {text: string, removed: boolean}`

- [ ] **Step 1: Write the failing tests.**
  - `checkPlugin(postgres, {env:{}, which: () => null})` returns a failing check with the exact text `"uvx not found"` and a fix mentioning `https://docs.astral.sh/uv/`, plus a failing check with the exact text `"DATABASE_URI is not set"`.
  - `checkPlugin(oracle-db, {env:{SQLCL_PATH:"C:/sqlcl/bin/sql.exe"}, which: p => p})` returns all `ok`.
  - `removeLegacyBlock` removes the block, including the one surrounding newline, and leaves the text before and after byte-identical. Text without the block gives `removed:false` with the same text.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `doctor.js` and `legacy.js`.
- [ ] **Step 4: Wire the `cli.js` commands** (commander, program name `dev-needs`, version read from `package.json`):
  - `list`: the plugins with their skills and MCP server names.
  - `install [plugins...] --editors <ids> --scope local|global --mcp --dry-run`: with no plugins given, an enquirer multiselect. `--mcp` is only allowed with `--scope local`.
  - `remove [plugins...] --scope <scope> --yes`
  - `status --scope <scope>`
  - `doctor <plugin>`: exits 1 when any check fails.
  - `cleanup-legacy --yes`: applies `removeLegacyBlock` to `~/.claude/CLAUDE.md`, shows the removed block first, and asks for confirmation unless `--yes`.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Smoke test with `node cli/bin/cli.js list` and `node cli/bin/cli.js doctor postgres` (exits 1 unless `DATABASE_URI` and `uvx` are present).
- [ ] **Step 6: Commit** with `feat(cli): add doctor, cleanup-legacy and commands`.

---

## Phase 3: Cleanup and docs

### Task 7: Remove old code, rewrite docs

**Files:**
- Delete: `dev-skills-cli/`, `packages/`, root `cli.js`, `editors.js`, `patcher.js`, `.npmrc.example`, `docs/superpowers/specs/2026-06-03-skills-monorepo-design.md`, `docs/superpowers/plans/2026-06-03-skills-monorepo.md`
- Modify: `README.md`, `AGENTS.md`, `package.json` (dependencies: drop `boxen`, `ora`, `figures`, `fs-extra` if unused)
- Create: `CHANGELOG.md`

- [ ] **Step 1:** Run `git rm -r` on the delete list. The old spec contains a personal email; it goes with that file. Check with `git grep -nE "@[A-Za-z0-9.-]+\.com" -- ':!plugins/oracle-db/skills'`, which must print nothing.
- [ ] **Step 2: Rewrite `README.md`.** Keep the banner and header style. Sections:
  - What it is.
  - Plugin catalog table (from the spec).
  - Install with Claude Code: `/plugin marketplace add Yuga-Assist/dev-needs`, `claude plugin install <p>@dev-needs --scope project`, commit `.claude/settings.json`, and the `extraKnownMarketplaces` snippet.
  - Install for other editors (`npx github:Yuga-Assist/dev-needs install …`).
  - Database setup (links to the two plugin READMEs).
  - Safety model.
  - `doctor`.
  - Migrating from v1: run `npx github:Yuga-Assist/dev-needs cleanup-legacy`.
  - Contributing a skill or plugin (folder layout plus `npm test` plus `claude plugin validate . --strict`).
  - License: MIT, with a third-party notice for the Oracle guides.
- [ ] **Step 3:** Rewrite `AGENTS.md` to match the new layout (repo tree, test command, rules from Global Constraints).
- [ ] **Step 4:** Write `CHANGELOG.md` with `2.0.0`: the marketplace, the plugins, the CLI rewrite, and the breaking changes (roles removed, `~/.dev-needs` meta removed).
- [ ] **Step 5:** Set `package.json` `version` to `2.0.0` and the CLI version to match. Run `npm install`, then `npm test` (expected PASS), then `claude plugin validate . --strict` (expected `Validation passed`).
- [ ] **Step 6: Commit** with `chore!: remove legacy CLI and packages, document v2`. Push `feat/plugin-marketplace` and open the PR into `dev`.

### Task 8: Live check on a sample project (manual)

- [ ] **Step 1:** In a scratch project, run `claude plugin marketplace add C:\D\dev-needs` (the local path), then `claude plugin install postgres@dev-needs --scope project`, and restart Claude Code. Expected: `/mcp` lists `plugin:postgres:postgres`. With `DATABASE_URI` pointing at a test database, `list_schemas` works, and an `INSERT` through `execute_sql` is refused in restricted mode.
- [ ] **Step 2:** Do the same for `oracle-db` against a test Oracle database with a saved connection. Expected: `list-connections` shows the saved name. Record the result of open item O2 in `plugins/oracle-db/README.md`.
- [ ] **Step 3:** Run `npx github:Yuga-Assist/dev-needs#feat/plugin-marketplace cleanup-legacy` on this machine. Expected: the broken "Dev Skills" block leaves `~/.claude/CLAUDE.md`, and nothing else changes.
