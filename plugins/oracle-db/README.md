# oracle-db

Oracle Database skills (148 guides plus `oracle-exception`) and Oracle's SQLcl MCP server (`sqlcl`).

Guides are derived from [krisrice/oracle-db-skills](https://github.com/krisrice/oracle-db-skills), MIT licensed. The upstream licence is kept in `LICENSE-oracle-db-skills`.

## Install

```
/plugin marketplace add Yuga-Assist/dev-needs
claude plugin install oracle-db@dev-needs --scope project
```

Commit `.claude/settings.json` so teammates get the plugin too.

## Prerequisites

- SQLcl 25.2 or later
- JRE 17 or 21
- Node.js on your `PATH` (runs the SQL guard)

Check the version:

```
sql -V
```

If `sql` is not on your `PATH`, set `SQLCL_PATH` (see Variables).

## Save a connection

The MCP server uses connections saved by SQLcl (stored in `~/.dbtools`). Do not put a password on the command line; SQLcl prompts for it.

```
sql /nolog
conn -save <name> -savepwd <user>@//<host>:1521/<service>
```

Then ask Claude to list connections and connect with `<name>`.

## Use a read-only database user (mandatory)

Restrict level 4 does NOT block DML or DDL sent through `run-sql`. The restrict level only limits SQLcl commands (host, file, script commands), not the SQL statements the connected user is allowed to run. Always save the connection with a database user that has only the privileges you want the model to have (for example `SELECT` on the needed schemas).

## Restrict levels

`-R <level>` is set from `SQLCL_RESTRICT`. SQLcl defaults to 4 under `-mcp`.

| Level | Effect |
|---|---|
| 0 | No restrictions |
| 1 | Blocks host / OS commands |
| 2 | Level 1 plus file-saving commands (`save`, `spool`, `store`) |
| 3 | Level 2 plus script execution (`@`, `@@`, `get`, `start`) |
| 4 | Level 3 plus 100+ more commands (default under `-mcp`) |

## Variables

| Variable | Default | Purpose |
|---|---|---|
| `SQLCL_PATH` | `sql` | Path to the SQLcl executable |
| `SQLCL_RESTRICT` | `4` | Restrict level passed as `-R` |
| `TNS_ADMIN` | unset | Directory containing `tnsnames.ora` / wallet, if you connect by TNS alias |

## Audit

SQLcl logs MCP activity to the `DBTOOLS$MCP_LOG` table in the connected schema. It also sets `V$SESSION.MODULE` (the client) and `V$SESSION.ACTION` (the model), so sessions started through MCP can be identified.

## SQL guard

The plugin ships a `PreToolUse` hook that checks every `run-sql` and `run-sqlcl` call before it runs:

- **Read-only SQL** (`SELECT`, `WITH`, `EXPLAIN`, `SHOW`, `DESCRIBE`, `VALUES`) runs as usual.
- **Anything that may change the database** makes Claude Code ask you first, with the reason: `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `SELECT ... INTO`, DDL (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`), `GRANT`/`REVOKE`, PL/SQL or `DO` blocks, `CALL`/`EXEC`/`EXECUTE`, `COPY`, `SET`, `LOCK`, `SELECT ... FOR UPDATE`, known side-effect functions (`setval`, `nextval`, `dblink`, large-object and admin `pg_` functions), and any statement it cannot classify.
- `run-sqlcl` passes only `desc`, `describe`, `info`, `info+`, `show`, `help`, `version` and `ddl`; every other SQLcl command (for example `load` or `liquibase`) asks.

Keywords inside string literals and comments are ignored, so `SELECT 'DROP' FROM dual` is not flagged.

Modes, set with `DEV_NEEDS_SQL_GUARD` in your shell or in the `env` block of `.claude/settings.local.json`:

| Value | Effect |
|-------|--------|
| unset or `ask` | Ask before writes (default) |
| `deny` | Block writes outright; Claude sees the reason |
| `off` | Disable the guard |

The guard runs with `node`, so Node.js must be on your `PATH`. If the guard cannot run, the call is blocked rather than let through (needs Claude Code 2.1.295 or later; older versions let the call continue).

It catches accidents; it is **not a security boundary**. A user-defined function called from a `SELECT` can still write, a determined or prompt-injected model may find SQL the guard misreads, and a prompt you approve runs as typed. The read-only database user is the real control and stays mandatory.

## Optional: deny the SQL tools

`run-sql` sends SQL to the database (including DML and DDL) and `run-sqlcl` runs SQLcl commands. To block both, add this to `.claude/settings.local.json` (personal, git-ignored) or to `.claude/settings.json` (committed, applies to the whole team):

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

Denying `run-sql` leaves the server metadata-only (`list-connections`, `connect`, `disconnect`). The read-only database user remains the real protection.

## Tip: SQLcl on Windows

If `sql` is not on `PATH`, set `SQLCL_PATH` to the full path of `sql.exe` / `sql.cmd`.

## Open item O2

Verify on a real database whether SQLcl's `DBTOOLS$MCP_LOG` table creation fails for a read-only user. If it does, document the extra grant needed.
