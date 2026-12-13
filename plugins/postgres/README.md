# postgres

PostgreSQL skill plus the [postgres-mcp](https://github.com/crystaldba/postgres-mcp) server (MIT), read-only by default. Supports PostgreSQL 15+ (12 best-effort).

## Install

```
/plugin marketplace add Yuga-Assist/dev-needs
claude plugin install postgres@dev-needs --scope project
```

Commit `.claude/settings.json` so teammates get the plugin too.

## Prerequisites

- `uv` / `uvx`: <https://docs.astral.sh/uv/getting-started/installation/>
- Python 3.12 or later
- Node.js on your `PATH` (runs the SQL guard)

## DATABASE_URI

The server reads the connection string from the `DATABASE_URI` environment variable. Set it in your shell, or in `.claude/settings.local.json` under `env` (this file is meant to stay local; before adding a password, confirm `git check-ignore .claude/settings.local.json` reports it as ignored). Never put it in `.claude/settings.json`, `.mcp.json` or any other committed file.

```json
{
  "env": {
    "DATABASE_URI": "postgresql://<user>:<password>@<host>:5432/<database>"
  }
}
```

Replace the placeholders with your own values.

## Use a read-only role (mandatory)

A read-only role is mandatory. Restricted mode is the server's guard; the role is the database's guard. Use both. Connect with a role that can only read:

```sql
CREATE ROLE ai_ro LOGIN;
GRANT pg_read_all_data TO ai_ro;
```

Set a password for the role separately (for example with `\password ai_ro` in psql).

For a narrower grant than `pg_read_all_data`, give the role `GRANT SELECT` per schema instead (for example `GRANT USAGE ON SCHEMA app TO ai_ro; GRANT SELECT ON ALL TABLES IN SCHEMA app TO ai_ro;`).

## Access modes

Set with `POSTGRES_MCP_ACCESS_MODE` (default `restricted`).

| Mode | Behaviour |
|---|---|
| `restricted` | Read-only transactions plus an execution-time limit |
| `unrestricted` | Full read/write. Use for development databases only |

```
POSTGRES_MCP_ACCESS_MODE=unrestricted
```

Set `POSTGRES_MCP_ACCESS_MODE` only in your shell or in `.claude/settings.local.json` under `env`. Never set it in the committed `.claude/settings.json`: that would switch every teammate to unrestricted mode.

## Tools

- `list_schemas`
- `list_objects`
- `get_object_details`
- `execute_sql`
- `explain_query`
- `get_top_queries`
- `analyze_workload_indexes`
- `analyze_query_indexes`
- `analyze_db_health`

In Claude Code they appear as `mcp__plugin_postgres_postgres__<tool>`.

## SQL guard

The plugin ships a `PreToolUse` hook that checks every `execute_sql` and `explain_query` call before it runs:

- **Read-only SQL** (`SELECT`, `WITH`, `EXPLAIN`, `SHOW`, `DESCRIBE`, `VALUES`) runs as usual.
- **Anything that may change the database** makes Claude Code ask you first, with the reason: `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `SELECT ... INTO`, DDL (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`), `GRANT`/`REVOKE`, PL/SQL or `DO` blocks, `CALL`/`EXEC`/`EXECUTE`, `COPY`, `SET`, `LOCK`, `SELECT ... FOR UPDATE`, known side-effect functions (`setval`, `nextval`, `dblink`, large-object and admin `pg_` functions), and any statement it cannot classify.
- `explain_query` is checked too, because `analyze` runs the query.

Keywords inside string literals and comments are ignored, so `SELECT 'DROP' FROM dual` is not flagged.

Modes, set with `DEV_NEEDS_SQL_GUARD` in your shell or in the `env` block of `.claude/settings.local.json`:

| Value | Effect |
|-------|--------|
| unset or `ask` | Ask before writes (default) |
| `deny` | Block writes outright; Claude sees the reason |
| `off` | Disable the guard |

The guard runs with `node`, so Node.js must be on your `PATH`. If the guard cannot run, the call is blocked rather than let through (needs Claude Code 2.1.295 or later; older versions let the call continue).

It catches accidents; it is **not a security boundary**. A user-defined function called from a `SELECT` can still write, a determined or prompt-injected model may find SQL the guard misreads, and a prompt you approve runs as typed. The real controls are the read-only role and restricted access mode; the guard matters most when you switch to unrestricted mode.

## Optional: deny free-form SQL

To block `execute_sql` entirely, add to `.claude/settings.local.json` (personal) or `.claude/settings.json` (committed, whole team):

```json
{
  "permissions": {
    "deny": ["mcp__plugin_postgres_postgres__execute_sql"]
  }
}
```
