import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { ROOT, EXPECTED_PLUGINS } from '../helpers/repo.js';

test('loadCatalog returns every plugin; local ones with skills', () => {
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

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function fakeRoot({ source = './plugins/p', skillName = 'ok', folder = 'ok' } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dn-r-'));
  fs.mkdirSync(path.join(root, '.claude-plugin'));
  fs.writeFileSync(path.join(root, '.claude-plugin', 'marketplace.json'), JSON.stringify({ plugins: [{ name: 'p', source }] }));
  const pd = path.join(root, 'plugins', 'p');
  fs.mkdirSync(path.join(pd, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(pd, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'p', version: '1' }));
  fs.mkdirSync(path.join(pd, 'skills', folder), { recursive: true });
  fs.writeFileSync(path.join(pd, 'skills', folder, 'SKILL.md'), `---\nname: ${skillName}\ndescription: d\n---\n`);
  return root;
}

test('loadCatalog accepts a well-formed fake root', () => {
  assert.equal(loadCatalog(fakeRoot())[0].skills[0].name, 'ok');
});

test('loadCatalog rejects bad skill names, mismatches and bad sources', () => {
  assert.throws(() => loadCatalog(fakeRoot({ skillName: '../evil' })), /skill name/);
  assert.throws(() => loadCatalog(fakeRoot({ skillName: 'other' })), /skill name/);
  assert.throws(() => loadCatalog(fakeRoot({ source: '../x' })), /invalid source/);
  assert.throws(() => loadCatalog(fakeRoot({ source: './a/../../x' })), /invalid source/);
});

test('loadCatalog wraps JSON errors', () => {
  const root = fakeRoot();
  fs.writeFileSync(path.join(root, 'plugins', 'p', '.claude-plugin', 'plugin.json'), '{bad');
  assert.throws(() => loadCatalog(root), /plugin\.json: invalid JSON/);
});
