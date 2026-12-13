import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { mergeProjectMcp } from '../../cli/lib/mcp.js';
import { ROOT } from '../helpers/repo.js';

const pg = loadCatalog(ROOT).find((p) => p.name === 'postgres');
const mkcwd = () => fs.mkdtempSync(path.join(os.tmpdir(), 'dn-m-'));

test('writes new .mcp.json', () => {
  const cwd = mkcwd();
  const r = mergeProjectMcp([pg], { cwd });
  assert.deepEqual(r.added, ['postgres']);
  const raw = fs.readFileSync(path.join(cwd, '.mcp.json'), 'utf8');
  assert.ok(raw.endsWith('\n'));
  assert.deepEqual(JSON.parse(raw), { mcpServers: { postgres: pg.mcpServers.postgres } });
});

test('existing server is skipped and file untouched', () => {
  const cwd = mkcwd();
  const p = path.join(cwd, '.mcp.json');
  const orig = '{"other":1,"mcpServers":{"postgres":{"command":"mine"}}}';
  fs.writeFileSync(p, orig);
  const r = mergeProjectMcp([pg], { cwd });
  assert.deepEqual(r.skipped, ['postgres']);
  assert.deepEqual(r.added, []);
  assert.equal(fs.readFileSync(p, 'utf8'), orig);
});

test('preserves existing keys when adding', () => {
  const cwd = mkcwd();
  const p = path.join(cwd, '.mcp.json');
  fs.writeFileSync(p, '{"other":1,"mcpServers":{"x":{"command":"y"}}}');
  mergeProjectMcp([pg], { cwd });
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  assert.equal(j.other, 1);
  assert.deepEqual(j.mcpServers.x, { command: 'y' });
  assert.ok(j.mcpServers.postgres);
});

test('invalid JSON throws and file is unchanged', () => {
  const cwd = mkcwd();
  const p = path.join(cwd, '.mcp.json');
  fs.writeFileSync(p, '{ not json');
  assert.throws(() => mergeProjectMcp([pg], { cwd }), /is not valid JSON; not modified/);
  assert.equal(fs.readFileSync(p, 'utf8'), '{ not json');
});

test('dryRun does not write', () => {
  const cwd = mkcwd();
  const r = mergeProjectMcp([pg], { cwd, dryRun: true });
  assert.deepEqual(r.added, ['postgres']);
  assert.equal(fs.existsSync(path.join(cwd, '.mcp.json')), false);
});

test('non-object mcpServers throws and file is unchanged', () => {
  for (const raw of ['{"mcpServers":"x"}', '{"mcpServers":[]}', '{"mcpServers":3}']) {
    const cwd = mkcwd();
    const p = path.join(cwd, '.mcp.json');
    fs.writeFileSync(p, raw);
    assert.throws(() => mergeProjectMcp([pg], { cwd }), /mcpServers is not an object; not modified/);
    assert.equal(fs.readFileSync(p, 'utf8'), raw);
  }
});

test('BOM-prefixed .mcp.json parses', () => {
  const cwd = mkcwd();
  fs.writeFileSync(path.join(cwd, '.mcp.json'), '\uFEFF{"mcpServers":{}}');
  assert.deepEqual(mergeProjectMcp([pg], { cwd }).added, ['postgres']);
});
