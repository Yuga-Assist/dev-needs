import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { checkPlugin, expandVars } from '../../cli/lib/doctor.js';
import { ROOT } from '../helpers/repo.js';

const cat = loadCatalog(ROOT);
const get = (n) => cat.find((p) => p.name === n);

test('postgres: uvx missing and DATABASE_URI unset', () => {
  const r = checkPlugin(get('postgres'), { env: {}, which: () => null });
  const uvx = r.find((c) => c.check === 'uvx not found');
  assert.ok(uvx && !uvx.ok);
  assert.match(uvx.fix, /https:\/\/docs\.astral\.sh\/uv\//);
  const db = r.find((c) => c.check === 'DATABASE_URI is not set');
  assert.ok(db && !db.ok);
  assert.match(db.fix, /\.claude\/settings\.local\.json/);
});

test('oracle-db: all ok with SQLCL_PATH', () => {
  const r = checkPlugin(get('oracle-db'), { env: { SQLCL_PATH: 'C:/sqlcl/bin/sql.exe' }, which: (p) => p });
  assert.ok(r.length > 0);
  assert.ok(r.every((c) => c.ok), JSON.stringify(r));
});

test('oracle-db: sql missing gives SQLcl fix', () => {
  const r = checkPlugin(get('oracle-db'), { env: {}, which: () => null });
  const c = r.find((x) => x.check === 'sql not found');
  assert.ok(c && /SQLcl 25\.2/.test(c.fix) && /SQLCL_PATH/.test(c.fix));
});

test('plugin without MCP servers', () => {
  const r = checkPlugin(get('dev-core'), { env: {}, which: () => null });
  assert.deepEqual(r, [{ check: 'no MCP servers', ok: true }]);
});

test('expandVars', () => {
  assert.deepEqual(expandVars('${A:-x}', {}), { value: 'x', missing: [] });
  assert.deepEqual(expandVars('${A:-x}', { A: '' }), { value: '', missing: [] });
  assert.deepEqual(expandVars('p-${B}-${A:-y}', { A: 'q' }), { value: 'p--q', missing: ['B'] });
});
