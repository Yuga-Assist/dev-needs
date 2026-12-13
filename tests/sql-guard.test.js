import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { PLUGINS_DIR } from './helpers/repo.js';
import { classifySql, classifySqlcl, decide } from '../plugins/postgres/hooks/sql-guard.mjs';

const ORACLE_SCRIPT = join(PLUGINS_DIR, 'oracle-db', 'hooks', 'sql-guard.mjs');
const PG_SCRIPT = join(PLUGINS_DIR, 'postgres', 'hooks', 'sql-guard.mjs');

const PG_EXEC = 'mcp__plugin_postgres_postgres__execute_sql';
const PG_EXPLAIN = 'mcp__plugin_postgres_postgres__explain_query';
const ORA_SQL = 'mcp__plugin_oracle-db_sqlcl__run-sql';
const ORA_SQLCL = 'mcp__plugin_oracle-db_sqlcl__run-sqlcl';

// ── classifySql ───────────────────────────────────────────────────────────────

const READ_ONLY = [
  'SELECT * FROM orders',
  'select id, name from customers where id = 1;',
  'WITH x AS (SELECT 1) SELECT * FROM x',
  'EXPLAIN SELECT * FROM t',
  'SHOW search_path',
  'DESCRIBE employees',
  'VALUES (1), (2)',
  "SELECT 'DROP TABLE x' AS note FROM dual",            // keyword inside a string literal
  'SELECT "update", "delete" FROM audit',               // quoted identifiers
  "SELECT q'[it's DELETE time]' FROM dual",             // Oracle q-quote
  'SELECT $$ INSERT INTO t $$ AS body',                 // Postgres dollar quote
  'SELECT last_update, created_at FROM t',              // words that only contain keywords
  '-- DELETE FROM t\nSELECT 1',                         // line comment
  '/* DROP TABLE t */ SELECT 1',                        // block comment
  'SELECT 1; SELECT 2;',
];

for (const sql of READ_ONLY) {
  test(`read-only: ${JSON.stringify(sql)}`, () => {
    assert.deepEqual(classifySql(sql), { safe: true, reasons: [] });
  });
}

const WRITES = [
  ['INSERT INTO t VALUES (1)', 'INSERT'],
  ['update t set a = 1', 'UPDATE'],
  ['DELETE FROM t', 'DELETE'],
  ['MERGE INTO t USING s ON (1=1) WHEN MATCHED THEN UPDATE SET a = 1', 'MERGE'],
  ['DROP TABLE t', 'DROP'],
  ['TRUNCATE t', 'TRUNCATE'],
  ['ALTER TABLE t ADD c INT', 'ALTER'],
  ['CREATE TABLE t (a INT)', 'CREATE'],
  ['GRANT SELECT ON t TO bob', 'GRANT'],
  ['REVOKE SELECT ON t FROM bob', 'REVOKE'],
  ['WITH d AS (DELETE FROM t RETURNING *) SELECT * FROM d', 'DELETE'],
  ['EXPLAIN ANALYZE DELETE FROM t', 'DELETE'],
  ['SELECT * FROM t FOR UPDATE', 'UPDATE'],
  ['SELECT 1; DROP TABLE t', 'DROP'],
  ['BEGIN DELETE FROM t; END;', 'BEGIN'],
  ['DO $$ BEGIN PERFORM 1; END $$', 'DO'],
  ['CALL purge_orders()', 'CALL'],
  ['COPY t FROM \'/tmp/x\'', 'COPY'],
  ['VACUUM t', 'VACUUM'],
  ['SET ROLE admin', 'SET'],
  ['SELECT setval(\'s\', 1)', 'SETVAL'],
  ['SELECT pg_terminate_backend(123)', 'PG_TERMINATE_BACKEND'],
];

for (const [sql, keyword] of WRITES) {
  test(`write (${keyword}): ${JSON.stringify(sql)}`, () => {
    const r = classifySql(sql);
    assert.equal(r.safe, false);
    assert.ok(r.reasons.some((x) => x.includes(keyword)), `reasons ${JSON.stringify(r.reasons)} should mention ${keyword}`);
  });
}

test('unterminated string literal is not safe (fail closed)', () => {
  const r = classifySql("SELECT 'oops FROM t");
  assert.equal(r.safe, false);
  assert.ok(r.reasons.some((x) => /could not parse/i.test(x)));
});

test('unknown statement start is not safe', () => {
  assert.equal(classifySql('FROBNICATE t').safe, false);
});

test('empty SQL is safe', () => {
  assert.deepEqual(classifySql('   '), { safe: true, reasons: [] });
});

// ── classifySqlcl ─────────────────────────────────────────────────────────────

for (const cmd of ['desc employees', 'DESCRIBE hr.jobs', 'info employees', 'info+ employees', 'show user', 'help', 'version', 'ddl employees']) {
  test(`SQLcl read-only: ${cmd}`, () => assert.equal(classifySqlcl(cmd).safe, true));
}

for (const cmd of ['load employees data.csv', 'liquibase update', 'set feedback off', 'apex export 100', '']) {
  test(`SQLcl not read-only: ${JSON.stringify(cmd)}`, () => assert.equal(classifySqlcl(cmd).safe, false));
}

// ── decide ────────────────────────────────────────────────────────────────────

function input(tool_name, tool_input) {
  return { hook_event_name: 'PreToolUse', tool_name, tool_input };
}

test('read-only query → no decision (normal permission flow)', () => {
  assert.equal(decide(input(PG_EXEC, { sql: 'SELECT 1' }), {}), null);
});

test('write query → ask, with the reason', () => {
  const out = decide(input(PG_EXEC, { sql: 'DELETE FROM orders' }), {});
  assert.equal(out.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(out.hookSpecificOutput.permissionDecision, 'ask');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /SQL guard/);
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /DELETE/);
});

test('DEV_NEEDS_SQL_GUARD=deny → deny', () => {
  const out = decide(input(ORA_SQL, { sql: 'DROP TABLE t' }), { DEV_NEEDS_SQL_GUARD: 'deny' });
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
});

test('DEV_NEEDS_SQL_GUARD=off → no decision even for writes', () => {
  assert.equal(decide(input(ORA_SQL, { sql: 'DROP TABLE t' }), { DEV_NEEDS_SQL_GUARD: 'off' }), null);
});

test('unknown DEV_NEEDS_SQL_GUARD value falls back to ask', () => {
  const out = decide(input(ORA_SQL, { sql: 'DROP TABLE t' }), { DEV_NEEDS_SQL_GUARD: 'banana' });
  assert.equal(out.hookSpecificOutput.permissionDecision, 'ask');
});

test('SQL is found in any string field of tool_input (field name unknown)', () => {
  const out = decide(input(ORA_SQL, { statement: 'TRUNCATE t', other: 1 }), {});
  assert.equal(out.hookSpecificOutput.permissionDecision, 'ask');
});

test('explain_query is checked too', () => {
  const out = decide(input(PG_EXPLAIN, { sql: 'DELETE FROM t', analyze: true }), {});
  assert.equal(out.hookSpecificOutput.permissionDecision, 'ask');
});

test('run-sqlcl uses the SQLcl command rules', () => {
  assert.equal(decide(input(ORA_SQLCL, { sqlcl: 'desc employees' }), {}), null);
  assert.equal(decide(input(ORA_SQLCL, { sqlcl: 'load t data.csv' }), {}).hookSpecificOutput.permissionDecision, 'ask');
});

test('a tool the guard does not know → no decision', () => {
  assert.equal(decide(input('mcp__plugin_postgres_postgres__list_schemas', {}), {}), null);
});

test('malformed input → ask (fail closed)', () => {
  const out = decide(null, {});
  assert.equal(out.hookSpecificOutput.permissionDecision, 'ask');
});

// ── packaging ─────────────────────────────────────────────────────────────────

test('both plugins ship the same sql-guard.mjs', () => {
  assert.equal(readFileSync(ORACLE_SCRIPT, 'utf8'), readFileSync(PG_SCRIPT, 'utf8'));
});

for (const [plugin, tools] of [['postgres', [PG_EXEC, PG_EXPLAIN]], ['oracle-db', [ORA_SQL, ORA_SQLCL]]]) {
  test(`${plugin} hooks.json wires PreToolUse to sql-guard for its SQL tools`, () => {
    const cfg = JSON.parse(readFileSync(join(PLUGINS_DIR, plugin, 'hooks', 'hooks.json'), 'utf8'));
    const entries = cfg.hooks.PreToolUse;
    assert.equal(entries.length, 1);
    const { matcher } = entries[0];
    assert.ok(matcher.startsWith('^') && matcher.endsWith('$'), 'matcher must be anchored (Claude Code regex matchers are unanchored)');
    const re = new RegExp(matcher);
    for (const t of tools) assert.ok(re.test(t), `matcher should match ${t}`);
    assert.ok(!re.test(`mcp__plugin_${plugin}_x__list`), 'matcher must not match other tools');
    assert.ok(!re.test(`${tools[0]}_extra`), 'matcher must not match longer names');
    const h = entries[0].hooks[0];
    assert.equal(h.type, 'command');
    // shell form (works on every Claude Code version; exec-form args may be ignored by older ones)
    assert.equal(h.command, 'node "${CLAUDE_PLUGIN_ROOT}/hooks/sql-guard.mjs"');
    assert.equal(h.args, undefined);
    assert.equal(h.onFailure, 'block', 'a crashed or missing guard must block, not let SQL through');
    assert.ok(Number.isInteger(h.timeout) && h.timeout > 0 && h.timeout <= 30);
  });
}

// ── end to end: the script as Claude Code runs it ─────────────────────────────

function runScript(script, stdin, env = {}) {
  return spawnSync(process.execPath, [script], {
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, DEV_NEEDS_SQL_GUARD: '', ...env },
  });
}

test('script: write → exit 0 with ask JSON on stdout', () => {
  const r = runScript(PG_SCRIPT, JSON.stringify(input(PG_EXEC, { sql: 'DROP TABLE t' })));
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, 'ask');
});

test('script: read-only → exit 0, empty stdout', () => {
  const r = runScript(ORACLE_SCRIPT, JSON.stringify(input(ORA_SQL, { sql: 'SELECT 1 FROM dual' })));
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), '');
});

test('script: garbage stdin → exit 0 with ask JSON (fail closed)', () => {
  const r = runScript(PG_SCRIPT, 'not json');
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, 'ask');
});

// ── review regressions ────────────────────────────────────────────────────────

const BYPASSES = [
  ['SELECT * INTO new_t FROM t', 'postgres', 'INTO'],
  ['EXPLAIN ANALYZE SELECT * INTO new_t FROM t', 'postgres', 'INTO'],
  ['SELECT "setval"(\'s\', 1)', 'postgres', 'SETVAL'],
  ['SELECT pg_catalog."pg_terminate_backend"(123)', 'postgres', 'PG_TERMINATE_BACKEND'],
  ['SELECT U&"\\0073etval"(\'s\',1)', 'postgres', 'escaped identifier'],
  ['--\rDROP TABLE t', 'postgres', 'DROP'],
  ['SELECT 1; --\rDELETE FROM t', 'postgres', 'DELETE'],
  ['SELECT 1 AS é$x$, setval(\'s\',1) AS ü$x$', 'postgres', 'SETVAL'],
  ['SELECT 1 é$x$ FROM dual;\nDELETE FROM t;\nSELECT 1 é$x$ FROM dual', 'oracle', 'DELETE'],
  ["SELECT * FROM dblink('dbname=x','DROP TABLE t') AS r(x text)", 'postgres', 'DBLINK'],
  ['SELECT nextval(\'s\')', 'postgres', 'NEXTVAL'],
  ['SELECT lo_from_bytea(0, \'x\')', 'postgres', 'LO_FROM_BYTEA'],
  ['SELECT pg_switch_wal()', 'postgres', 'PG_SWITCH_WAL'],
  ['SELECT pg_read_file(\'/etc/passwd\')', 'postgres', 'PG_READ_FILE'],
  ["SELECT 1 FROM dual\n/\nexec dbms_stats.gather_table_stats('A','B')", 'oracle', 'EXEC'],
  ['SELECT 1 FROM dual\n/\ncall p()', 'oracle', 'CALL'],
  ['EXPLAIN ANALYZE EXECUTE s', 'postgres', 'EXECUTE'],
];

for (const [sql, dialect, keyword] of BYPASSES) {
  test(`review bypass is caught (${dialect}): ${JSON.stringify(sql)}`, () => {
    const r = classifySql(sql, dialect);
    assert.equal(r.safe, false, `should not be safe: ${sql}`);
    assert.ok(r.reasons.some((x) => x.toUpperCase().includes(keyword.toUpperCase())), `reasons ${JSON.stringify(r.reasons)} should mention ${keyword}`);
  });
}

test('Oracle text: $ is an identifier character, not a dollar quote', () => {
  assert.equal(classifySql('SELECT v$session.sid FROM v$session', 'oracle').safe, true);
});

test('Postgres text: q-quote rules do not apply', () => {
  // in Postgres, q'...' is the identifier q followed by a normal string
  assert.equal(classifySql("SELECT q'x' FROM t", 'postgres').safe, true);
});

test('RENAME as a column name is not flagged; RENAME statement is', () => {
  assert.equal(classifySql('SELECT rename FROM t').safe, true);
  assert.equal(classifySql('RENAME t TO u').safe, false);
});

test('only the SQL field is classified when present (model field ignored)', () => {
  assert.equal(decide(input(ORA_SQL, { sql: 'SELECT 1 FROM dual', model: 'claude-opus-4-5', mcp_client: 'claude-code' }), {}), null);
  assert.equal(decide(input(ORA_SQLCL, { sqlcl: 'desc emp', model: 'claude-opus-4-5' }), {}), null);
  assert.equal(decide(input(PG_EXPLAIN, { sql: 'SELECT * FROM users', hypothetical_indexes: [{ table: 'users', columns: ['email'], using: 'btree' }] }), {}), null);
});

test('SQLcl: commands chained with ; are each checked; ddl ... save is flagged', () => {
  assert.equal(classifySqlcl('show user; drop table t').safe, false);
  assert.equal(classifySqlcl('ddl emp save x.sql').safe, false);
});

test('crash/unreadable path respects deny mode', () => {
  assert.equal(decide(null, { DEV_NEEDS_SQL_GUARD: 'deny' }).hookSpecificOutput.permissionDecision, 'deny');
});

test('script: multi-byte UTF-8 survives stdin', () => {
  const r = runScript(PG_SCRIPT, JSON.stringify(input(PG_EXEC, { sql: "SELECT 'ünïcødé ✓' AS x" })));
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), '');
});

// ── re-review regressions ─────────────────────────────────────────────────────

for (const sql of [
  "SELECT query_to_xml('select setval(''s'',1)', true, false, '')",
  "SELECT ts_stat('SELECT to_tsvector(setval(''s'',1)::text)')",
  "SELECT cursor_to_xml('c', 1, true, false, '')",
]) {
  test(`function that runs a string as SQL is flagged: ${sql.slice(0, 40)}`, () => {
    assert.equal(classifySql(sql, 'postgres').safe, false);
  });
}

for (const sql of [
  "SELECT 1 FROM dual\n\nCOMMENT ON TABLE t IS 'x';",
  'SELECT 1 FROM dual\n\nPURGE RECYCLEBIN;',
  'SELECT 1 FROM dual\r\n\r\nPURGE RECYCLEBIN;',
]) {
  test(`Oracle: blank line ends a statement: ${JSON.stringify(sql)}`, () => {
    assert.equal(classifySql(sql, 'oracle').safe, false);
  });
}

for (const [sql, dialect] of [
  ['SELECT * FROM pg_replication_slots', 'postgres'],
  ['SELECT lo_value FROM t', 'postgres'],
  ['SELECT 1 FROM t@dblink_prod', 'oracle'],
  ['SELECT seq_name FROM user_sequences', 'oracle'],
]) {
  test(`no false positive (${dialect}): ${sql}`, () => {
    assert.equal(classifySql(sql, dialect).safe, true);
  });
}

test('Postgres replication/large-object writers are still flagged', () => {
  assert.equal(classifySql("SELECT pg_replication_origin_create('x')", 'postgres').safe, false);
  assert.equal(classifySql('SELECT pg_replication_slot_advance(\'s\', \'0/0\')', 'postgres').safe, false);
  assert.equal(classifySql('SELECT lo_create(0)', 'postgres').safe, false);
});

test('a SQL tool call with no SQL text → ask (fail closed)', () => {
  assert.equal(decide(input(ORA_SQL, { model: 'DROP TABLE x' }), {}).hookSpecificOutput.permissionDecision, 'ask');
  assert.equal(decide(input(PG_EXEC, {}), {}).hookSpecificOutput.permissionDecision, 'ask');
});
