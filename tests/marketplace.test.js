import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, PLUGINS_DIR, EXPECTED_PLUGINS, readJson, readMarketplace, pluginDirs } from './helpers/repo.js';

test('marketplace.json has name, owner and the 8 expected plugins', () => {
  const mp = readMarketplace();
  assert.equal(mp.name, 'dev-needs');
  assert.equal(typeof mp.owner?.name, 'string');
  assert.ok(mp.owner.name.trim().length > 0, 'owner.name must be non-empty');
  assert.ok(Array.isArray(mp.plugins), 'plugins must be an array');
  assert.deepEqual(mp.plugins.map((p) => p.name).sort(), [...EXPECTED_PLUGINS].sort());
});

test('each plugin source is relative, safe, and matches its plugin.json', () => {
  const mp = readMarketplace();
  assert.ok(Array.isArray(mp.plugins) && mp.plugins.length > 0, 'marketplace has no plugins');
  for (const entry of mp.plugins) {
    assert.equal(typeof entry.source, 'string', `${entry.name}: source must be a string`);
    assert.ok(entry.source.startsWith('./'), `${entry.name}: source must start with ./`);
    assert.ok(!entry.source.includes('..'), `${entry.name}: source must not contain ..`);
    const manifestPath = join(ROOT, entry.source, '.claude-plugin', 'plugin.json');
    assert.ok(existsSync(manifestPath), `${entry.name}: missing ${entry.source}/.claude-plugin/plugin.json`);
    const manifest = readJson(manifestPath, `${entry.name} plugin.json`);
    assert.equal(manifest.name, entry.name, `${entry.name}: plugin.json name mismatch`);
    assert.equal(manifest.version, entry.version, `${entry.name}: plugin.json version mismatch`);
  }
});

test('every folder under plugins/ is listed in marketplace.json', () => {
  const mp = readMarketplace();
  const listed = new Set((mp.plugins ?? []).map((p) => p.source.replace(/^\.\//, '').replace(/\/$/, '')));
  for (const dir of pluginDirs()) {
    assert.ok(listed.has(`plugins/${dir}`), `plugins/${dir} is not listed in marketplace.json`);
  }
});
