---
name: postgres
description: PostgreSQL querying, EXPLAIN analysis, indexing and safe migrations with the postgres MCP server. Use when querying or changing a PostgreSQL database, reading a query plan, choosing an index, or planning a migration.
---

# PostgreSQL with the postgres MCP server

The tools below come from the `postgres` MCP server bundled with this plugin. The server runs in `restricted` (read-only) mode unless the user has set `POSTGRES_MCP_ACCESS_MODE=unrestricted`.

## Read before you write

- Call `list_schemas`, then `list_objects`, then `get_object_details` for each table you will touch. Check columns, types, constraints and existing indexes before writing SQL.
- Do not guess table or column names.

## Check the plan before heavy queries

- Run `explain_query` before executing any query that may scan a large table or join several. Look for sequential scans on big tables, bad row estimates and expensive sorts.
- Use `analyze_query_indexes` or `analyze_workload_indexes` to get index suggestions, and confirm them with `explain_query`.

## Restricted mode: no DDL or DML

- In restricted mode, `execute_sql` runs read-only transactions. Never try to work around this.
- If the task needs `INSERT`, `UPDATE`, `DELETE` or DDL, stop and ask the user to switch the server to unrestricted mode (development databases only). Do not attempt it yourself.

## Migration checklist

- PostgreSQL DDL is transactional: wrap related changes in one transaction so a failure rolls back cleanly.
- Create indexes on live tables with `CREATE INDEX CONCURRENTLY` (it cannot run inside a transaction block).
- Set `lock_timeout` (and `statement_timeout` where suitable) before DDL so a blocked migration fails fast instead of queueing behind long transactions and blocking other sessions.
- Add columns as nullable or with a constant default; backfill in batches; add `NOT NULL` or constraints afterwards (`NOT VALID` then `VALIDATE CONSTRAINT`).
- Write the rollback statement before you run the migration.

## Health and performance

- `analyze_db_health` for index, vacuum, connection, buffer cache and replication health.
- `get_top_queries` to find the slowest or most resource-heavy statements (needs `pg_stat_statements`).
