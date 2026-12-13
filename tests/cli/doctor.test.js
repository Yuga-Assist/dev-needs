import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { checkPlugin, expandVars, mergeSettingsEnv } from '../../cli/lib/doctor.js';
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
  assert.deepEqual(expandVars('${B}', { B: '' }), { value: '', missing: ['B'] });
  assert.deepEqual(expandVars('p-${B}-${A:-y}', { A: 'q' }), { value: 'p--q', missing: ['B'] });
});

test('empty DATABASE_URI counts as not set', () => {
  const r = checkPlugin(get('postgres'), { env: { DATABASE_URI: '' }, which: (p) => p });
  assert.ok(r.some((c) => c.check === 'DATABASE_URI is not set' && !c.ok));
});

test('mergeSettingsEnv layers settings env over base; later wins; ignores junk', () => {
  const base = { A: '1', B: '2' };
  const out = mergeSettingsEnv(base, { env: { B: 'x', C: 'y' } }, null, { env: 'nope' }, { env: { C: 'z', D: 5 } });
  assert.deepEqual(out, { A: '1', B: 'x', C: 'z', D: '5' });
  assert.deepEqual(base, { A: '1', B: '2' });
  const r = checkPlugin(get('postgres'), { env: mergeSettingsEnv({}, { env: { DATABASE_URI: 'postgresql://h/db' } }), which: (p) => p });
  assert.ok(r.every((c) => c.ok), JSON.stringify(r));
});
