#!/usr/bin/env node
// sql-guard.mjs — Claude Code PreToolUse hook shipped by the dev-needs
// oracle-db and postgres plugins (identical copy in each plugin).
//
// Read-only SQL passes through untouched. SQL that may change the database
// (DML, DDL, SELECT INTO, grants, PL/SQL blocks, procedure calls, side-effect
// functions, anything it can't classify) gets a permission prompt ("ask"), so
// a person confirms every write. DEV_NEEDS_SQL_GUARD=deny blocks instead;
// =off disables.
//
// It catches accidents; it is not a security boundary. A user-defined
// function called from a SELECT can still write, and a determined or
// prompt-injected model may find a form this lexer misreads. Connect with a
// read-only database user; for Postgres keep the server in restricted mode.

import { pathToFileURL } from 'node:url';

const READ_START = new Set(['SELECT', 'WITH', 'EXPLAIN', 'SHOW', 'DESC', 'DESCRIBE', 'VALUES', 'TABLE']);
const WRITE_ANYWHERE = new Set([
  'INSERT', 'UPDATE', 'DELETE', 'MERGE', 'UPSERT', 'DROP', 'TRUNCATE', 'ALTER', 'CREATE',
  'GRANT', 'REVOKE', 'INTO', 'EXEC', 'EXECUTE', 'CALL', 'BEGIN', 'DECLARE', 'LOCK',
]);
// Functions with side effects (or that run a query given as a string, which
// the lexer can't see into). NEXTVAL applies to both dialects; the rest are
// Postgres functions and are only checked for Postgres SQL.
const COMMON_SIDE_EFFECT_FUNCTIONS = new Set(['NEXTVAL']);
const PG_SIDE_EFFECT_FUNCTIONS = new Set([
  'SETVAL', 'SET_CONFIG', 'PG_RELOAD_CONF', 'PG_SWITCH_WAL', 'PG_PROMOTE', 'PG_NOTIFY',
  'PG_READ_FILE', 'PG_READ_BINARY_FILE', 'PG_FILE_WRITE', 'PG_FILE_UNLINK', 'PG_FILE_RENAME',
  'PG_TERMINATE_BACKEND', 'PG_CANCEL_BACKEND',
  'LO_CREATE', 'LO_CREAT', 'LO_OPEN', 'LO_UNLINK', 'LO_IMPORT', 'LO_EXPORT', 'LO_FROM_BYTEA',
  'LO_PUT', 'LO_TRUNCATE', 'LO_TRUNCATE64', 'LOWRITE',
  'PG_REPLICATION_ORIGIN_CREATE', 'PG_REPLICATION_ORIGIN_DROP', 'PG_REPLICATION_ORIGIN_ADVANCE',
  'PG_REPLICATION_ORIGIN_SESSION_SETUP', 'PG_REPLICATION_SLOT_ADVANCE',
  'QUERY_TO_XML', 'QUERY_TO_XMLSCHEMA', 'QUERY_TO_XML_AND_XMLSCHEMA', 'CURSOR_TO_XML',
  'CURSOR_TO_XMLSCHEMA', 'TS_STAT',
]);
const PG_SIDE_EFFECT_PREFIXES = [
  'DBLINK', 'PG_CREATE_', 'PG_DROP_', 'PG_STAT_RESET', 'PG_ADVISORY_', 'PG_LOGICAL_SLOT_',
];
const SAFE_SQLCL = new Set(['desc', 'describe', 'info', 'info+', 'information', 'show', 'help', 'version', 'ddl']);

// Fields that carry the SQL text. Other fields (model, mcp_client,
// hypothetical_indexes, ...) are not SQL and are not classified.
const SQL_FIELDS = ['sql', 'query', 'statement'];
const SQLCL_FIELDS = ['sqlcl', 'command', 'sql'];
const NOT_SQL_FIELDS = new Set(['model', 'mcp_client']);

const Q_CLOSE = { '[': ']', '{': '}', '(': ')', '<': '>' };

// Identifier characters: ASCII letters, digits, _ $ # and anything non-ASCII
// (Postgres and Oracle both allow non-ASCII letters in identifiers).
const isIdent = (c) => c !== undefined && (/[A-Za-z0-9_$#]/.test(c) || c.charCodeAt(0) >= 0x80);

// Replace comments and quoted text with spaces so keywords inside them are
// ignored. Quoted identifiers are returned separately (they can name a
// function). dialect: 'postgres' | 'oracle' | undefined (apply both).
// Returns { text, quotedIdents, notes } or { error }.
export function stripSql(sql, dialect) {
  const pg = dialect !== 'oracle';
  const ora = dialect !== 'postgres';
  let out = '';
  const quotedIdents = [];
  const notes = [];
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const c = sql[i];
    const next = sql[i + 1];
    if (c === '-' && next === '-') {
      // Postgres ends a line comment at \n or \r.
      let j = i + 2;
      while (j < n && sql[j] !== '\n' && sql[j] !== '\r') j++;
      out += ' ';
      i = j;
      continue;
    }
    if (c === '/' && next === '*') {
      const end = sql.indexOf('*/', i + 2);
      if (end === -1) return { error: 'unterminated comment' };
      out += ' ';
      i = end + 2;
      continue;
    }
    // Oracle q-quote: q'[...]', Q'{...}', nq'(...)', q'!...!'
    if (ora && (c === 'q' || c === 'Q') && next === "'" && !isIdent(prevNonN(sql, i))) {
      const open = sql[i + 2];
      if (open === undefined) return { error: 'unterminated quote' };
      const close = (Q_CLOSE[open] ?? open) + "'";
      const end = sql.indexOf(close, i + 3);
      if (end === -1) return { error: 'unterminated quote' };
      out += ' ';
      i = end + 2;
      continue;
    }
    // Postgres U&"..." escaped identifier: its name can't be checked reliably.
    if (pg && (c === 'U' || c === 'u') && next === '&' && sql[i + 2] === '"' && !isIdent(sql[i - 1])) {
      notes.push('escaped identifier (U&"...")');
      out += ' ';
      i += 2;
      continue;
    }
    if (c === "'") {
      const escapes = pg && (sql[i - 1] === 'E' || sql[i - 1] === 'e') && !isIdent(sql[i - 2]);
      let j = i + 1;
      for (;;) {
        if (j >= n) return { error: 'unterminated string' };
        if (escapes && sql[j] === '\\') { j += 2; continue; }
        if (sql[j] === "'") {
          if (sql[j + 1] === "'") { j += 2; continue; }
          break;
        }
        j++;
      }
      out += ' ';
      i = j + 1;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let name = '';
      for (;;) {
        if (j >= n) return { error: 'unterminated quoted identifier' };
        if (sql[j] === '"') {
          if (sql[j + 1] === '"') { name += '"'; j += 2; continue; }
          break;
        }
        name += sql[j];
        j++;
      }
      quotedIdents.push(name);
      out += ' ';
      i = j + 1;
      continue;
    }
    if (pg && c === '$' && !isIdent(sql[i - 1])) {
      const m = /^\$([A-Za-z_\u0080-￿][A-Za-z0-9_\u0080-￿]*)?\$/.exec(sql.slice(i));
      if (m) {
        const end = sql.indexOf(m[0], i + m[0].length);
        if (end === -1) return { error: 'unterminated dollar quote' };
        out += ' ';
        i = end + m[0].length;
        continue;
      }
    }
    out += c;
    i++;
  }
  return { text: out, quotedIdents, notes };
}

// The character before a q-quote, skipping an N/n prefix (nq'...').
function prevNonN(sql, i) {
  const p = sql[i - 1];
  return p === 'n' || p === 'N' ? sql[i - 2] : p;
}

const words = (s) => (s.match(/[\p{L}_][\p{L}\p{N}_$#]*/gu) ?? []).map((w) => w.toUpperCase());

const isSideEffect = (name, dialect) =>
  COMMON_SIDE_EFFECT_FUNCTIONS.has(name) ||
  (dialect !== 'oracle' &&
    (PG_SIDE_EFFECT_FUNCTIONS.has(name) || PG_SIDE_EFFECT_PREFIXES.some((p) => name.startsWith(p))));

// Statements end at ';' or at a line holding only '/' (SQL*Plus / SQLcl). For
// Oracle a blank line also ends one (SQLcl's default SQLBLANKLINES OFF).
const SPLIT_PG = /;|^[ \t]*\/[ \t]*$/m;
const SPLIT_ORACLE = /;|^[ \t]*\/[ \t]*$|\r?\n[ \t]*\r?\n/m;

export function classifySql(sql, dialect) {
  const stripped = stripSql(String(sql ?? ''), dialect);
  if (stripped.error) return { safe: false, reasons: [`could not parse (${stripped.error})`] };
  const reasons = [...stripped.notes];
  for (const stmt of stripped.text.split(dialect === 'postgres' ? SPLIT_PG : SPLIT_ORACLE)) {
    const w = words(stmt);
    if (w.length === 0) continue;
    if (!READ_START.has(w[0])) reasons.push(`statement starts with ${w[0]}`);
    for (const x of w) {
      if (WRITE_ANYWHERE.has(x)) reasons.push(`contains ${x}`);
      else if (isSideEffect(x, dialect)) reasons.push(`calls ${x}`);
    }
  }
  for (const q of stripped.quotedIdents) {
    const name = q.toUpperCase();
    if (isSideEffect(name, dialect)) reasons.push(`calls ${name}`);
  }
  return { safe: reasons.length === 0, reasons: [...new Set(reasons)] };
}

export function classifySqlcl(cmd) {
  const parts = String(cmd ?? '').split(/\r?\n|;/).map((l) => l.trim()).filter(Boolean);
  if (parts.length === 0) return { safe: false, reasons: ['empty SQLcl command'] };
  const reasons = [];
  for (const part of parts) {
    const tokens = part.split(/\s+/).map((t) => t.toLowerCase());
    if (!SAFE_SQLCL.has(tokens[0])) reasons.push(`SQLcl command ${tokens[0]}`);
    else if (tokens.includes('save')) reasons.push(`SQLcl ${tokens[0]} ... save writes a file`);
  }
  return { safe: reasons.length === 0, reasons: [...new Set(reasons)] };
}

function* stringsIn(v, key) {
  if (key !== undefined && NOT_SQL_FIELDS.has(key)) return;
  if (typeof v === 'string') yield v;
  else if (Array.isArray(v)) for (const x of v) yield* stringsIn(x);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* stringsIn(x, k);
}

// The SQL text of a tool call: the known SQL field(s) when present,
// otherwise every string except known non-SQL fields (fail closed).
function sqlTexts(toolInput, fields) {
  if (toolInput && typeof toolInput === 'object' && !Array.isArray(toolInput)) {
    const known = fields.map((f) => toolInput[f]).filter((v) => typeof v === 'string');
    if (known.length > 0) return known;
  }
  return [...stringsIn(toolInput)];
}

function output(decision, reason) {
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: decision,
      permissionDecisionReason: reason,
    },
  };
}

function guardMode(env) {
  const mode = String(env?.DEV_NEEDS_SQL_GUARD ?? '').trim().toLowerCase();
  if (mode === 'off') return { off: true };
  const decision = mode === 'deny' ? 'deny' : 'ask';
  const tail = decision === 'deny'
    ? 'Blocked because DEV_NEEDS_SQL_GUARD=deny.'
    : 'Approve only if you intend to change the database.';
  return { decision, tail };
}

// Returns the hook's JSON output, or null to let the normal permission flow decide.
export function decide(input, env = {}) {
  const mode = guardMode(env);
  if (mode.off) return null;
  const { decision, tail } = mode;

  if (!input || typeof input !== 'object' || typeof input.tool_name !== 'string') {
    return output(decision, `SQL guard could not read the tool call. ${tail}`);
  }
  const tool = input.tool_name;
  const dialect = tool.includes('_oracle-db_') ? 'oracle' : tool.includes('_postgres_') ? 'postgres' : undefined;
  let classify;
  let fields;
  if (/__run-sqlcl$/.test(tool)) { classify = classifySqlcl; fields = SQLCL_FIELDS; }
  else if (/__(run-sql|execute_sql|explain_query)$/.test(tool)) { classify = (s) => classifySql(s, dialect); fields = SQL_FIELDS; }
  else return null;

  const texts = sqlTexts(input.tool_input, fields);
  if (texts.length === 0) {
    return output(decision, `SQL guard found no SQL text in this ${tool.split('__').pop()} call. ${tail}`);
  }
  const reasons = [];
  for (const s of texts) {
    const r = classify(s);
    if (!r.safe) reasons.push(...r.reasons);
  }
  if (reasons.length === 0) return null;
  const short = tool.split('__').pop();
  return output(decision, `SQL guard: this ${short} call may change the database (${[...new Set(reasons)].join(', ')}). ${tail}`);
}

async function main() {
  process.stdin.setEncoding('utf8');
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let result;
  try {
    result = decide(JSON.parse(raw), process.env);
  } catch {
    result = decide(null, process.env);
  }
  if (result) process.stdout.write(JSON.stringify(result) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    const mode = guardMode(process.env);
    if (mode.off) return;
    process.stdout.write(JSON.stringify(output(mode.decision, `SQL guard failed unexpectedly. ${mode.tail}`)) + '\n');
  });
}
