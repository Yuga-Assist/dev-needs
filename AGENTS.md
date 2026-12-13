# AGENTS.md - dev-needs

AI agent reference for the `dev-needs` repo. Read before making any changes.

## Purpose

`dev-needs` is a Claude Code plugin marketplace (name `dev-needs`) plus an `npx` CLI for other editors. Plugins bundle skills and, for databases, MCP servers. `plugins/*/skills/*/SKILL.md` is the single source of truth; the CLI reads it at run time and there is no hand-kept registry.

## Repository layout

```
dev-needs/
├── .claude-plugin/marketplace.json   marketplace catalog
├── plugins/
│   ├── dev-core/        code-review, git-workflow, unit-testing, security-checklist, bug-triage, karpathy-guidelines
│   ├── support/         log-analysis, performance-triage, incident-response
│   ├── productivity/    caveman, grill-me, teaching
│   ├── platform-dev/    java-debugging, appserver-tuning, cicd-pipeline, schema-migration, security-patching
│   ├── api/             api-design
│   ├── oracle-db/       oracle-db (index + 148 guides), oracle-exception; .mcp.json (sqlcl)
│   └── postgres/        postgres; .mcp.json (postgres-mcp)
│       each plugin: .claude-plugin/plugin.json, skills/<name>/SKILL.md, optional .mcp.json and README.md
├── cli/                 the `dev-needs` npx installer (bin/cli.js)
├── tests/               node --test suites
├── docs/superpowers/    design spec and plan
└── .github/workflows/ci.yml   npm ci + npm test on Node 22
```

## Commands

```bash
npm ci                                  # install
npm test                                # node --test "tests/**/*.test.js"
claude plugin validate . --strict       # must print "Validation passed"
node cli/bin/cli.js --help              # CLI: list, install, remove, status, doctor, cleanup-legacy
```

## Rules

- Marketplace name is `dev-needs`. Plugin names, exactly: `dev-core`, `support`, `productivity`, `platform-dev`, `oracle-db`, `postgres`, `api`.
- Every `source` in marketplace.json starts with `./` and contains no `..`.
- Every SKILL.md has frontmatter `name` (equal to its folder name) and a non-empty `description` of at most 1024 characters that says what the skill does and when to use it.
- No credential, password or connection string with a user and password anywhere in the repo. MCP configs use `${VAR}` / `${VAR:-default}` only.
- Postgres server: `uvx postgres-mcp==0.3.0 --access-mode=${POSTGRES_MCP_ACCESS_MODE:-restricted}`, env `DATABASE_URI=${DATABASE_URI}`.
- Oracle server: command `${SQLCL_PATH:-sql}`, args `-R ${SQLCL_RESTRICT:-4} -mcp`.
- `engines.node` is `>=22`. Test script is `node --test "tests/**/*.test.js"`.
- The CLI never writes editor settings files and never writes `CLAUDE.md`. The only exception is `cleanup-legacy`, which removes the `<!-- ms-skills -->` block.
- Work on a feature branch cut from `dev`; open PRs into `dev`. Never commit to `main`.
- Non-Claude editors map to `.agents/skills`, which is unverified (open item O3).
