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
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-2.2.0-blue.svg" alt="Version 2.2.0"></a>
  <a href="https://docs.claude.com/en/docs/claude-code/plugins"><img src="https://img.shields.io/badge/Claude%20Code-plugin%20marketplace-8A2BE2.svg" alt="Claude Code plugin marketplace"></a>
  <img src="https://img.shields.io/badge/plugins-7-orange.svg" alt="7 plugins">
  <img src="https://img.shields.io/badge/node-%3E%3D22-brightgreen" alt="Node.js">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#which-plugins-for-my-project">Plugins</a> ·
  <a href="#prerequisites">Prerequisites</a> ·
  <a href="#install-with-claude-code">Claude Code</a> ·
  <a href="#use-with-ai-dlc-step-by-step">With AI-DLC</a> ·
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

## What's new in 2.2.0

- **`herdr`:** Herdr's skill (Apache-2.0), for running coding agents in the Herdr terminal multiplexer. It needs the `herdr` binary installed separately.
- **`modern-web-guidance`:** Google Chrome's guides on current HTML, CSS and JS practice (Apache-2.0). Its main skill runs `npx -y modern-web-guidance@latest` at use time; see [Safety model](#safety-model).
- **Installer:** reads plugins that are a single skill folder, and fetches only the needed folder of a big repository.

Both new plugins are external: pinned to one commit of someone else's repository.

Full list in [CHANGELOG.md](CHANGELOG.md).

## What's new in 2.1.0

- **`web-qa` plugin:** the Chrome DevTools MCP server, a read-only `qa-verifier` agent and a browser-verification skill.
- **`mattpocock-skills`:** Matt Pocock's engineering skills as an external plugin pinned to one commit.
- **SQL guard** in `oracle-db` and `postgres` (plugins 1.1.x): read-only SQL runs, anything that may write asks first.
- **Installer:** `install all`, `remove all`, a richer `status`, no duplicate copies of skills already enabled as Claude Code plugins, and warnings for the agents, hooks and MCP servers it can't install.
- **README:** project guide, generated plugin reference, and step-by-step setup with AI-DLC.

Full list in [CHANGELOG.md](CHANGELOG.md).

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

## Which plugins for my project?

dev-needs ships four kinds of tooling, bundled into plugins: **skills** (guidance Claude loads when a task matches, or when you type its `/command`), **MCP servers** (live connections to databases and to a browser), **agents** (subagents Claude delegates a job to, each limited to the tools it needs) and **hooks** (checks that run automatically around tool calls).

Install per project with `claude plugin install <plugin>@dev-needs --scope project` and commit `.claude/settings.json`.

| If the project... | Install | You get |
|-------------------|---------|---------|
| Is any code project | `dev-core` | Code review, git workflow, unit tests, security checklist, bug triage, coding guidelines |
| Has on-call or production support work | `support` | Log analysis, performance triage, incident response |
| Runs Java services (WebLogic / Tomcat, GitLab CI, Oracle schema changes) | `platform-dev` | Java debugging, app server tuning, CI/CD pipelines, schema migrations, security patching |
| Uses an Oracle database | `oracle-db` | 148 Oracle guides, ORA- error analysis, the SQLcl MCP server and the SQL guard hook |
| Uses a PostgreSQL database | `postgres` | Postgres skill, the postgres-mcp server (read-only by default) and the SQL guard hook |
| Has a web UI | `web-qa` | The Chrome DevTools MCP server, the `qa-verifier` agent and browser verification guidance |
| Designs or changes APIs | `api` | REST / GraphQL / OpenAPI design guidance |
| Builds web UI (HTML, CSS, client-side JS) or Chrome extensions | `modern-web-guidance` | Google Chrome's guides on current web platform practice (217 of them) and a Chrome extensions skill (third-party, pinned). **Its main skill runs `npx -y modern-web-guidance@latest` to search the guides** (see [Safety model](#safety-model)), needs network access, costs about 700 tokens of skill descriptions in every session, and its description makes Claude consult it at the start of most web UI tasks |
| Runs coding agents in [Herdr](https://herdr.dev), the terminal multiplexer for agents (third-party) | `herdr` | One skill that lets Claude inspect and control Herdr panes, tabs, workspaces and other agents. It acts only when you mention Herdr **and** Claude runs inside a Herdr pane (`HERDR_ENV=1`). Needs the `herdr` binary installed separately; costs about 130 tokens of description in every session |
| Wants Matt Pocock's engineering skills (third-party) | `mattpocock-skills` | Grilling, spec and ticket flows, TDD, code review, domain modelling; fetched from his repo at a pinned commit |
| Anyone who wants them | `productivity` | Terse mode, plan grilling, multi-session teaching |

**What to use when** (common situations):

| Situation | Use |
|-----------|-----|
| Reviewing a pull request or diff | `/dev-core:code-review` |
| A bug report or defect | `/dev-core:bug-triage`, then `/support:log-analysis` for the logs |
| Writing or fixing tests | `/dev-core:unit-testing` |
| Touching auth, input handling or secrets | `/dev-core:security-checklist` |
| Something is slow | `/support:performance-triage`, plus `/platform-dev:java-debugging` for JVM issues |
| A production outage | `/support:incident-response` |
| An `ORA-` error, lock or deadlock | `/oracle-db:oracle-exception` |
| Writing or tuning Oracle SQL / PL/SQL | `/oracle-db:oracle-db` (index of the guides) |
| Querying or migrating Postgres | `/postgres:postgres` |
| Changing a schema without downtime | `/platform-dev:schema-migration` |
| A CVE or pen-test finding | `/platform-dev:security-patching` |
| Verifying a UI change, a deployment or a front-end bug in a real browser | `@agent-web-qa:qa-verifier`, or `/web-qa:browser-verification` to do it yourself |
| Designing an endpoint or OpenAPI spec | `/api:api-design` |
| Stress-testing a plan before building | `/productivity:grill-me` |

Anthropic's `claude-code-setup` (recommends hooks, skills, MCP servers and agents for a codebase) can't be listed here: Claude Code reserves `claude-` names for Anthropic's own marketplace. Install it with `claude plugin install claude-code-setup@claude-plugins-official --scope project`; the [common-aidlc](https://github.com/Anegan-Inc/common-aidlc) `init` installs it by default.

Skills marked "automatically when relevant" also load on their own when your request matches their description; you don't have to type the command.

## Plugin reference

Every skill, MCP server and hook, per plugin.

<!-- catalog:start -->
<!-- Generated by `npm run catalog` from the plugin files. Edit SKILL.md, .mcp.json or hooks/hooks.json, not this section. -->

### `dev-core` 1.0.0

Core developer skills: code review, git workflow, unit testing, security checklist, bug triage and Karpathy coding guidelines

Install: `claude plugin install dev-core@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `bug-triage` | `/dev-core:bug-triage` | automatically when relevant | Systematic bug triage and root cause analysis: symptom, evidence, cause, fix, with priority scoring. Use when triaging a bug or defect, or investigating the root cause of a failure. |
| `code-review` | `/dev-core:code-review` | automatically when relevant | Code review checklist covering correctness, security, performance and readability. Use when reviewing a pull request or diff, or when refactoring code. |
| `git-workflow` | `/dev-core:git-workflow` | automatically when relevant | Git workflow guide: branch naming, conventional commits, PR templates, merge vs rebase, and release tagging. Use when creating branches, writing commits, opening pull requests, merging, rebasing or tagging releases. |
| `karpathy-guidelines` | `/dev-core:karpathy-guidelines` | automatically when relevant | Behavioral guidelines to reduce common LLM coding mistakes. Use when writing, reviewing, or refactoring code to avoid overcomplication, make surgical changes, surface assumptions, and define verifiable success criteria. |
| `security-checklist` | `/dev-core:security-checklist` | automatically when relevant | Security checklist covering OWASP Top 10, input validation, SQL injection, XSS, authentication and secrets management. Use when reviewing code for security, handling auth or user input, or assessing a vulnerability or CVE. |
| `unit-testing` | `/dev-core:unit-testing` | automatically when relevant | Unit testing patterns: AAA structure, test naming, mocking best practices, TDD and coverage goals. Use when writing or improving unit tests, mocking dependencies, doing TDD, or raising coverage. |

### `support` 1.0.0

Support skills: log analysis, performance triage and incident response

Install: `claude plugin install support@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `incident-response` | `/support:incident-response` | automatically when relevant | Incident response playbook: severity classification, escalation, communication and postmortems. Use when handling an outage, a P1 or P2 incident, or writing a postmortem. |
| `log-analysis` | `/support:log-analysis` | automatically when relevant | Log analysis guide: narrowing the time window, finding the first error, reading stack traces and correlating services. Use when investigating error logs, stack traces, exceptions or debug logs. |
| `performance-triage` | `/support:performance-triage` | automatically when relevant | Performance triage: isolate the bottleneck type (CPU, I/O, memory, concurrency) and find slow queries, N+1 patterns and latency causes. Use when something is slow, timing out, or using too much memory or CPU. |

### `productivity` 1.0.0

Productivity skills: caveman terse mode, grill-me plan interviews and multi-session teaching

Install: `claude plugin install productivity@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `caveman` | `/productivity:caveman` | automatically when relevant | Ultra-compressed communication mode that cuts token usage by dropping filler while keeping full technical accuracy. Use when the user says "caveman mode", "less tokens" or "be brief", or invokes /caveman. |
| `grill-me` | `/productivity:grill-me` | automatically when relevant | Interview the user relentlessly about a plan, bug, documents, prompts or design until reaching shared understanding, resolving each branch of the decision tree. Use when user wants to stress-test a plan, get grilled on their design, or mentions "grill me". |
| `teaching` | `/productivity:teaching` | only when you type it | Teach the user a new skill or concept over multiple sessions, tracking mission, lessons, learning records and reference materials in the workspace. Use when the user says \"teach me\", \"I want to learn\" or asks for a lesson or tutorial. |

### `platform-dev` 1.0.0

Platform developer skills: Java debugging, app server tuning, CI/CD pipelines, schema migration and security patching

Install: `claude plugin install platform-dev@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `appserver-tuning` | `/platform-dev:appserver-tuning` | automatically when relevant | WebLogic and Tomcat thread pool, datasource connection pool, and JVM tuning. Use when investigating stuck threads, connection pool exhaustion, or poor throughput. |
| `cicd-pipeline` | `/platform-dev:cicd-pipeline` | automatically when relevant | GitLab CI pipeline setup, build failure diagnosis, and artifact publishing. Use when a pipeline is broken, a stage is failing, or setting up a new pipeline. |
| `java-debugging` | `/platform-dev:java-debugging` | automatically when relevant | Heap dump analysis, thread dump reading, GC tuning, and remote debug setup for Java services. Use when diagnosing OOM errors, deadlocks, high CPU, or mysterious hangs. |
| `schema-migration` | `/platform-dev:schema-migration` | automatically when relevant | Zero-downtime DDL patterns, migration sequencing, and rollback strategy for Oracle schema changes. Use when planning or reviewing schema changes on a live system. |
| `security-patching` | `/platform-dev:security-patching` | automatically when relevant | CVE triage, dependency upgrade, and VAPT response workflow. Use when handling a security advisory, pen test finding, or dependency vulnerability scan result. |

### `web-qa` 1.0.0

Browser QA for web apps: the Chrome DevTools MCP server, a read-only qa-verifier agent and a browser-verification skill

Install: `claude plugin install web-qa@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `browser-verification` | `/web-qa:browser-verification` | automatically when relevant | Verify a web app in a real Chrome browser with the Chrome DevTools MCP server: load pages, walk user flows, and check console errors, failed requests, accessibility, layout and performance. Use when checking that a UI change works, reproducing a front-end bug, verifying a deployment, or running QA before a release. |

**Agents** (Claude delegates to them when relevant, or ask for one by name)

| Agent | Invoke | Uses | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `qa-verifier` | `@agent-web-qa:qa-verifier` | `chrome-devtools` MCP | Read-only QA verifier that tests a running web app in Chrome through the Chrome DevTools MCP server and reports PASS/FAIL per flow with evidence (console errors, failed requests, Lighthouse, performance, screenshots). Use after a UI change or deployment, before a release, or to reproduce a front-end bug. |

**MCP servers** (start automatically when the plugin is enabled)

| Server | Command | You must set | Setup |
|--------|---------|--------------|-------|
| `chrome-devtools` | `npx -y chrome-devtools-mcp@1.16.0 --isolated --headless=${DEV_NEEDS_CHROME_HEADLESS:-false} --no-usage-statistics --no-performance-crux` | nothing | - |

### `mattpocock-skills` 1.3.1 (external)

Matt Pocock's engineering skills (third-party, MIT): grilling, spec and ticket flows, TDD, code review, domain modelling and more

Source: [mattpocock/skills](https://github.com/mattpocock/skills/tree/49dd158d1076134a641b33efb035946536778336) pinned at `49dd158`. Its skills, agents and hooks are defined there; Claude Code namespaces them as `/mattpocock-skills:<skill>`.

Install: `claude plugin install mattpocock-skills@dev-needs --scope project`

### `herdr` 0.9.5 (external)

Herdr (third-party, Apache-2.0): lets Claude control Herdr, a terminal multiplexer for coding agents (panes, tabs, workspaces, other agents). Only acts when you mention Herdr and run inside a Herdr pane; needs the herdr binary

Source: [herdrdev/herdr](https://github.com/herdrdev/herdr/tree/2ecf19a92fc3a7fff75b6ce3655ef04f4625ec01/skills/herdr) pinned at `2ecf19a`. Its skills, agents and hooks are defined there; Claude Code namespaces them as `/herdr:<skill>`.

Install: `claude plugin install herdr@dev-needs --scope project`

### `modern-web-guidance` 1.0.5 (external)

Google Chrome's modern web guidance (third-party, Apache-2.0): 217 guides on current HTML, CSS and JS best practices, plus a Chrome extensions skill. Its main skill runs the npm package modern-web-guidance@latest to search the guides

Source: [googlechrome/modern-web-guidance](https://github.com/googlechrome/modern-web-guidance/tree/f86bda736bdb4cf7391e097b74adb0c2c8b700d0) pinned at `f86bda7`. Its skills, agents and hooks are defined there; Claude Code namespaces them as `/modern-web-guidance:<skill>`.

Install: `claude plugin install modern-web-guidance@dev-needs --scope project`

### `api` 1.0.0

API design skill for REST and GraphQL APIs and OpenAPI specs

Install: `claude plugin install api@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `api-design` | `/api:api-design` | automatically when relevant | Use when designing REST or GraphQL APIs, creating OpenAPI specifications, or planning API architecture. Covers resource modeling, versioning, pagination, error handling, and OpenAPI 3.1. |

### `oracle-db` 1.1.0

Oracle Database skills (148 guides, PL/SQL, tuning, ORDS, SQLcl) plus Oracle's SQLcl MCP server

Install: `claude plugin install oracle-db@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `oracle-db` | `/oracle-db:oracle-db` | automatically when relevant | Oracle Database reference index of 148 guides covering SQL, PL/SQL, performance tuning, security, ORDS, SQLcl, migrations, administration and containers. Use when writing, reviewing or tuning Oracle SQL or PL/SQL, or working with Oracle administration, ORDS, SQLcl or migrations. |
| `oracle-exception` | `/oracle-db:oracle-exception` | automatically when relevant | Root cause analysis for Oracle ORA- errors, locks, deadlocks, cursor leaks, and wait events. Use when investigating database exceptions or query failures. |

**MCP servers** (start automatically when the plugin is enabled)

| Server | Command | You must set | Setup |
|--------|---------|--------------|-------|
| `sqlcl` | `${SQLCL_PATH:-sql} -R ${SQLCL_RESTRICT:-4} -mcp` | nothing (see setup) | [setup](plugins/oracle-db/README.md) |

**Hooks** (active whenever the plugin is enabled)

| Event | Runs on | What it does |
|-------|---------|--------------|
| `PreToolUse` | `mcp__plugin_oracle-db_sqlcl__run-sql`, `mcp__plugin_oracle-db_sqlcl__run-sqlcl` | SQL guard: asks before any SQL that may change the database |

### `postgres` 1.1.1

PostgreSQL skill plus the postgres-mcp server, read-only by default

Install: `claude plugin install postgres@dev-needs --scope project`

| Skill | Invoke | Runs | What it does and when to use it |
|-------|--------|------|---------------------------------|
| `postgres` | `/postgres:postgres` | automatically when relevant | PostgreSQL querying, EXPLAIN analysis, indexing and safe migrations with the postgres MCP server. Use when querying or changing a PostgreSQL database, reading a query plan, choosing an index, or planning a migration. |

**MCP servers** (start automatically when the plugin is enabled)

| Server | Command | You must set | Setup |
|--------|---------|--------------|-------|
| `postgres` | `uvx postgres-mcp==0.3.0 --access-mode=${POSTGRES_MCP_ACCESS_MODE:-restricted}` | `DATABASE_URI` | [setup](plugins/postgres/README.md) |

**Hooks** (active whenever the plugin is enabled)

| Event | Runs on | What it does |
|-------|---------|--------------|
| `PreToolUse` | `mcp__plugin_postgres_postgres__execute_sql`, `mcp__plugin_postgres_postgres__explain_query` | SQL guard: asks before any SQL that may change the database |

<!-- catalog:end -->

## Prerequisites

| Needed for | Requirement |
|------------|-------------|
| The `npx` CLI | Node.js 22 or later |
| Claude Code plugins | Claude Code |
| `oracle-db` | SQLcl 25.2 or later, a JRE 17 or 21, and Node.js (SQL guard) |
| `postgres` | `uv` / `uvx`, Python 3.12 or later, and Node.js (SQL guard) |
| `web-qa` | Node.js 20.19+ or 22.12+, and Google Chrome |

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

## Use with AI-DLC (step by step)

dev-needs plugins work in any Claude Code project. With [AWS AI-DLC](https://github.com/awslabs/aidlc-workflows) they add skills, agents and MCP servers next to AI-DLC's stages. Anegan-Inc projects also install the mandatory **eng-standards** plugin from [common-aidlc](https://github.com/Anegan-Inc/common-aidlc) (private, org members only); its README has the same walkthrough from that side in [Manual setup](https://github.com/Anegan-Inc/common-aidlc#manual-setup-step-by-step), plus a one-command `npx github:Anegan-Inc/common-aidlc init` that does all of this.

Run these in PowerShell from **your project folder**. Every step is safe to repeat.

**0. Prerequisites.** Git, Claude Code, AI-DLC 2.12.0+ (`aidlc version`), and Node 22+ for the SQL guard and `web-qa`. See [Prerequisites](#prerequisites).

**1. Set up AI-DLC in the project** (skip `git init` if it's already a repo):

```powershell
Set-Location C:\path\to\your-project
```
```powershell
git init
```
```powershell
aidlc config --harness claude
```

**2. Add the marketplace at project scope**, so teammates get it from `.claude/settings.json`:

```powershell
claude plugin marketplace add Yuga-Assist/dev-needs --scope project
```

Anegan-Inc members also add `Anegan-Inc/common-aidlc` the same way.

**3. Install the plugins the project needs** (see [Which plugins for my project?](#which-plugins-for-my-project)), one command each:

```powershell
claude plugin install dev-core@dev-needs --scope project
```
```powershell
claude plugin install web-qa@dev-needs --scope project
```

Anegan-Inc members: `claude plugin install eng-standards@common-aidlc --scope project`, then `aidlc engine plugin sync`, then fill in the Engineering Profile ([common-aidlc: Configure a project](https://github.com/Anegan-Inc/common-aidlc#configure-a-project)).

**4. Extra setup for database and browser plugins:** `postgres` needs `DATABASE_URI` for a read-only role ([setup](plugins/postgres/README.md)), `oracle-db` a saved SQLcl connection for a read-only user ([setup](plugins/oracle-db/README.md)), `web-qa` Google Chrome. Check with `npx github:Yuga-Assist/dev-needs doctor <plugin>`.

**5. Start and check.** Close Claude Code, open it in the project folder, approve the project hooks, then **restart it fully**. Run `aidlc doctor --verbose`, then start work with `/aidlc <what you want to build>`. dev-needs skills load on their own when relevant, or type `/<plugin>:<skill>` (see [What to use when](#which-plugins-for-my-project)).

**6. Commit** `.claude`, `aidlc`, `.mcp.json`, `.gitattributes` and `.gitignore`.

## Install for other editors

**Using Claude Code? Use the plugins instead** (see [Install with Claude Code](#install-with-claude-code)). That's the only route that installs everything: skills, agents, hooks (including the SQL guard) and MCP servers.

The `npx` installer is for Cursor, Windsurf, Aider and other editors. It needs Node.js 22+, and **git** on your PATH for external plugins such as `mattpocock-skills`, which it fetches from GitHub at the pinned commit.

### What the installer installs

| Part | Installed? | Notes |
|------|-----------|-------|
| Skills | Yes | Copied into each editor's skills folder (see [Where skills land](#where-skills-land)) |
| MCP servers | Only with `--mcp` | Written to `./.mcp.json` in **Claude Code's format**; other editors need the servers copied into their own MCP config |
| Agents | **No** | For example `web-qa`'s `qa-verifier` |
| Hooks | **No** | For example the **SQL guard** of `oracle-db` and `postgres`: without it, database writes aren't checked, so connect with a read-only database user |

`install` prints a `warning:` line for every agent, hook or MCP server it skips, and `list` shows each plugin's skills, agents, MCP servers and hooks.

- **Already a Claude Code plugin?** If a plugin is enabled in the project's `.claude/settings.json` (or `settings.local.json`; `~/.claude/settings.json` for `--scope global`), `install` doesn't copy its skills for `claude-code`, because every skill would then appear twice. It still copies them for the other editors you name.
- **Same skill name in two plugins** (for example `code-review` in `dev-core` and `mattpocock-skills`): a skills folder holds one skill per name, so the second is skipped and the message names the plugin that has it. `--force` replaces it. As Claude Code plugins both work side by side (`/dev-core:code-review`, `/mattpocock-skills:code-review`).

### Examples

```bash
# See what's available: skills, agents, MCP servers, hooks
npx github:Yuga-Assist/dev-needs list

# Install into the current project (no names or --editors opens a picker)
npx github:Yuga-Assist/dev-needs install dev-core support --editors cursor,windsurf

# Preview without writing anything
npx github:Yuga-Assist/dev-needs install dev-core --editors cursor --dry-run

# Every plugin at once (needs git, for mattpocock-skills)
npx github:Yuga-Assist/dev-needs install all --editors cursor

# Install for your user instead of this project
npx github:Yuga-Assist/dev-needs install productivity --editors cursor --scope global

# External plugin (needs git; fetched from GitHub at its pinned commit)
npx github:Yuga-Assist/dev-needs install mattpocock-skills --editors cursor

# Also write the plugins' MCP servers to ./.mcp.json (local scope only)
npx github:Yuga-Assist/dev-needs install web-qa --editors cursor --mcp

# Replace a skill folder of the same name that dev-needs didn't install
npx github:Yuga-Assist/dev-needs install dev-core --editors cursor --force

# What's installed: skills the installer copied, plus dev-needs plugins enabled in Claude Code
npx github:Yuga-Assist/dev-needs status

# Removing what the installer copied (only what it recorded)
npx github:Yuga-Assist/dev-needs remove support --yes
npx github:Yuga-Assist/dev-needs remove all --yes

# Check a plugin's prerequisites (commands on PATH, required variables); exits 1 if anything is missing
npx github:Yuga-Assist/dev-needs doctor postgres

# Pin a release, and print the installer version
npx github:Yuga-Assist/dev-needs#v2.2.0 list
npx github:Yuga-Assist/dev-needs --version
```

`--mcp` writes Claude Code's `.mcp.json` format (including `${VAR:-default}`, which Claude Code expands). Other editors read their own MCP config files; that is unverified (see O3/O4).

For local installs, add `.dev-needs/` to your `.gitignore`: the state file records absolute paths and is not portable between machines.

Without a terminal (CI, pipes) the CLI never prompts: pass plugin names, `--editors`, and `--yes` for `remove` and `cleanup-legacy`.

### Commands

| Command | Purpose |
|---------|---------|
| `list` | List plugins with their skills, agents, MCP servers and hooks |
| `install [plugins...]` | Install plugin skills into editors; `all` installs every plugin |
| `remove [plugins...]` | Remove installed plugins (only paths the CLI recorded); `all` removes everything it recorded |
| `status` | Show what the installer copied, and which dev-needs plugins are enabled in Claude Code (flags duplicates) |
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
- **External plugins** (`mattpocock-skills`, `herdr`, `modern-web-guidance`) come from other people's repositories, pinned to one commit, and were read before being listed. A pin protects the files, not what a skill later tells Claude to run. `modern-web-guidance` runs `npx -y modern-web-guidance@latest …` (Google Chrome's npm package, published with provenance and no install scripts) to search its guides, so it always uses the newest published version of that package. When Claude asks to run it, approve that exact command; don't allowlist bare `npx *`. If your policy forbids unpinned runtime downloads, don't install this plugin.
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
npm run catalog          # regenerate the Plugin reference section of this README
npm test
claude plugin validate . --strict
```

The [Plugin reference](#plugin-reference) is generated from `SKILL.md`, `.mcp.json` and `hooks/hooks.json`; `npm test` fails if you forget `npm run catalog`. When you add a plugin, also add a row to [Which plugins for my project?](#which-plugins-for-my-project).

CI runs `npm ci` and `npm test` on Node 22.

Branches: open pull requests into `dev`; changes are promoted from `dev` to `main` by pull request. Claude Code and `npx github:` install from the default branch (`main`), so a change reaches users once it is on `main`.

## Status

2.2.0 is ready for a **team pilot**. Tests and CI cover the installer, the plugin files and the SQL guard. Not yet checked live: the SQL guard against a real Oracle or Postgres database, `web-qa` in a long browser session, the Cursor and Windsurf skill folders (open items O3 and O4), and anything on macOS or Linux (development and testing so far were on Windows). Please report what you hit.

## License

MIT, see [LICENSE](LICENSE).

Third-party notices:

- The Oracle guides in `plugins/oracle-db` are (c) Kris Rice, MIT, from krisrice/oracle-db-skills. See `plugins/oracle-db/LICENSE-oracle-db-skills`.
- [postgres-mcp](https://github.com/crystaldba/postgres-mcp) (crystaldba, MIT) is run through `uvx`; it is not bundled.
