import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, PLUGINS_DIR, EXPECTED_PLUGINS, readJson, readMarketplace, pluginDirs } from './helpers/repo.js';

test('marketplace.json has name, owner and the expected plugins', () => {
  const mp = readMarketplace();
  assert.equal(mp.name, 'dev-needs');
  assert.equal(typeof mp.owner?.name, 'string');
  assert.ok(mp.owner.name.trim().length > 0, 'owner.name must be non-empty');
  assert.ok(Array.isArray(mp.plugins), 'plugins must be an array');
  assert.deepEqual(mp.plugins.map((p) => p.name).sort(), [...EXPECTED_PLUGINS].sort());
});

test('no plugin uses a name Claude Code reserves for Anthropic', () => {
  for (const e of readMarketplace().plugins) {
    assert.ok(!/^(claude-|anthropic-|anthropics-|cc-plugin-)/.test(e.name) && !['claude', 'anthropic', 'anthropics', 'claude-code', 'claude-mods'].includes(e.name), `${e.name}: reserved name`);
  }
});

test('external plugin sources are pinned GitHub repos', () => {
  const mp = readMarketplace();
  const external = mp.plugins.filter((e) => typeof e.source !== 'string');
  assert.deepEqual(external.map((e) => e.name).sort(), ['herdr', 'mattpocock-skills', 'modern-web-guidance']);
  for (const e of external) {
    assert.ok(['url', 'git-subdir'].includes(e.source.source), `${e.name}: source type must be url or git-subdir`);
    assert.match(e.source.url, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\.git$/, `${e.name}: url must be an https GitHub .git URL`);
    assert.match(e.source.sha, /^[0-9a-f]{40}$/, `${e.name}: must be pinned to a full commit sha`);
    if (e.source.source === 'git-subdir') assert.ok(e.source.path && !e.source.path.includes('..'), `${e.name}: bad path`);
    assert.ok(e.version && e.description, `${e.name}: needs version and description`);
  }
  const mwg = mp.plugins.find((e) => e.name === 'modern-web-guidance').source;
  assert.deepEqual(mwg, { source: 'url', url: 'https://github.com/googlechrome/modern-web-guidance.git', sha: 'f86bda736bdb4cf7391e097b74adb0c2c8b700d0' });
  const herdr = mp.plugins.find((e) => e.name === 'herdr').source;
  assert.deepEqual(herdr, { source: 'git-subdir', url: 'https://github.com/herdrdev/herdr.git', path: 'skills/herdr', sha: '2ecf19a92fc3a7fff75b6ce3655ef04f4625ec01' });
  const mp2 = mp.plugins.find((e) => e.name === 'mattpocock-skills').source;
  assert.deepEqual(mp2, { source: 'url', url: 'https://github.com/mattpocock/skills.git', sha: '49dd158d1076134a641b33efb035946536778336' });
});

test('each local plugin source is relative, safe, and matches its plugin.json', () => {
  const mp = readMarketplace();
  assert.ok(Array.isArray(mp.plugins) && mp.plugins.length > 0, 'marketplace has no plugins');
  for (const entry of mp.plugins.filter((e) => typeof e.source === 'string')) {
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
  const listed = new Set((mp.plugins ?? []).filter((p) => typeof p.source === 'string').map((p) => p.source.replace(/^\.\//, '').replace(/\/$/, '')));
  for (const dir of pluginDirs()) {
    assert.ok(listed.has(`plugins/${dir}`), `plugins/${dir} is not listed in marketplace.json`);
  }
});
