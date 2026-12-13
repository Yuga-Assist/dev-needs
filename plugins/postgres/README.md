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

## Optional: deny free-form SQL

To block `execute_sql` entirely, add to `.claude/settings.local.json` (personal) or `.claude/settings.json` (committed, whole team):

```json
{
  "permissions": {
    "deny": ["mcp__plugin_postgres_postgres__execute_sql"]
  }
}
```
