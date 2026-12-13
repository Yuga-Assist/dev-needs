import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers/repo.js';
import { buildCatalog, START, END } from '../scripts/readme-catalog.mjs';

const readme = () => readFileSync(join(ROOT, 'README.md'), 'utf8').replace(/\r\n/g, '\n');

test('README catalog section is up to date (run: npm run catalog)', () => {
  const text = readme();
  const s = text.indexOf(START);
  const e = text.indexOf(END);
  assert.ok(s !== -1 && e > s, 'README.md must contain the catalog markers');
  assert.equal(text.slice(s, e + END.length), buildCatalog(ROOT));
});

test('catalog lists every skill with its invoke command', () => {
  const md = buildCatalog(ROOT);
  for (const [plugin, skill] of [['dev-core', 'code-review'], ['oracle-db', 'oracle-db'], ['postgres', 'postgres'], ['productivity', 'teaching']]) {
    assert.ok(md.includes(`\`/${plugin}:${skill}\``), `missing /${plugin}:${skill}`);
  }
});

test('catalog marks manual-only skills', () => {
  const md = buildCatalog(ROOT);
  const line = md.split('\n').find((l) => l.includes('`/productivity:teaching`'));
  assert.match(line, /only when you type it/);
});

test('catalog lists hooks with the tools they guard and MCP servers with their command', () => {
  const md = buildCatalog(ROOT);
  assert.match(md, /mcp__plugin_postgres_postgres__execute_sql/);
  assert.match(md, /mcp__plugin_oracle-db_sqlcl__run-sqlcl/);
  assert.match(md, /`uvx postgres-mcp==0\.3\.0/);
  assert.match(md, /PreToolUse/);
});
