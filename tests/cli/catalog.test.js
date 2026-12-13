import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { ROOT, EXPECTED_PLUGINS } from '../helpers/repo.js';

test('loadCatalog returns the 7 plugins with skills', () => {
  const cat = loadCatalog(ROOT);
  assert.deepEqual(cat.map((p) => p.name).sort(), [...EXPECTED_PLUGINS].sort());
  const core = cat.find((p) => p.name === 'dev-core');
  assert.ok(core.version && core.description);
  assert.ok(core.skills.some((s) => s.name === 'code-review' && s.description && s.dir));
  assert.equal(core.mcpServers, null);
});

test('oracle-db exposes sqlcl mcp server', () => {
  const o = loadCatalog(ROOT).find((p) => p.name === 'oracle-db');
  assert.deepEqual(o.mcpServers.sqlcl.args, ['-R', '${SQLCL_RESTRICT:-4}', '-mcp']);
});
