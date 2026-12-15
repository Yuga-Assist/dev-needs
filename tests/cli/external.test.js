import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadCatalog, validateExternalSource } from '../../cli/lib/catalog.js';
import { fetchExternal, loadPluginDir } from '../../cli/lib/external.js';
import { installPlugins } from '../../cli/lib/install.js';
import { ROOT } from '../helpers/repo.js';

const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim();

// A local git repo standing in for an upstream plugin repo.
function upstream({ manifestSkills } = {}) {
  const repo = tmp('dn-up-');
  git(repo, 'init', '-q', '-b', 'fixture');
  git(repo, 'config', 'user.email', 't@example.com');
  git(repo, 'config', 'user.name', 't');
  git(repo, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  const pd = path.join(repo, 'plugins', 'demo');
  fs.mkdirSync(path.join(pd, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(pd, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'demo', version: '2.0.0', ...(manifestSkills ? { skills: manifestSkills } : {}) }));
  for (const [dir, name] of [['skills/alpha', 'alpha'], ['skills/group/beta', 'beta-skill']]) {
    fs.mkdirSync(path.join(pd, dir), { recursive: true });
    fs.writeFileSync(path.join(pd, dir, 'SKILL.md'), `---\nname: ${name}\ndescription: ${name} does things. Use when testing.\n---\n\nbody\n`);
  }
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'test(fixture): add demo plugin');
  return { repo, sha: git(repo, 'rev-parse', 'HEAD') };
}

test('catalog lists external plugins without fetching them', () => {
  const ext = loadCatalog(ROOT).filter((p) => p.external);
  assert.deepEqual(ext.map((p) => p.name).sort(), ['mattpocock-skills']);
  const m = ext.find((p) => p.name === 'mattpocock-skills');
  assert.equal(m.external.url, 'https://github.com/mattpocock/skills.git');
  assert.equal(m.external.sha, '49dd158d1076134a641b33efb035946536778336');
  assert.deepEqual(m.skills, []);
  assert.equal(m.dir, null);
});

test('validateExternalSource rejects unpinned, non-GitHub or escaping sources', () => {
  const ok = { source: 'git-subdir', url: 'https://github.com/a/b.git', path: 'plugins/x', sha: 'a'.repeat(40) };
  assert.doesNotThrow(() => validateExternalSource('x', ok));
  assert.throws(() => validateExternalSource('x', { ...ok, sha: undefined }), /pinned/);
  assert.throws(() => validateExternalSource('x', { ...ok, sha: 'main' }), /pinned/);
  assert.throws(() => validateExternalSource('x', { ...ok, url: 'https://evil.example/b.git' }), /GitHub/);
  assert.throws(() => validateExternalSource('x', { ...ok, url: 'http://github.com/a/b.git' }), /GitHub/);
  assert.throws(() => validateExternalSource('x', { ...ok, path: '../../etc' }), /path/);
  assert.throws(() => validateExternalSource('x', { ...ok, path: '/abs' }), /path/);
  assert.throws(() => validateExternalSource('x', { ...ok, source: 'npm' }), /source type/);
});

test('fetchExternal checks out exactly the pinned commit and returns the plugin folder', () => {
  const { repo, sha } = upstream();
  const work = tmp('dn-work-');
  const dir = fetchExternal({ name: 'demo', external: { type: 'git-subdir', url: pathToFileURL(repo).href, path: 'plugins/demo', sha } }, { workDir: work });
  assert.equal(path.basename(dir), 'demo');
  assert.ok(fs.existsSync(path.join(dir, '.claude-plugin', 'plugin.json')));
});

test('fetchExternal fails clearly when the pinned commit does not exist', () => {
  const { repo } = upstream();
  assert.throws(
    () => fetchExternal({ name: 'demo', external: { type: 'url', url: pathToFileURL(repo).href, sha: 'f'.repeat(40) } }, { workDir: tmp('dn-work-') }),
    /could not fetch demo/i,
  );
});

test('loadPluginDir finds nested skills, or uses the manifest skills list when present', () => {
  const { repo } = upstream();
  const p = loadPluginDir(path.join(repo, 'plugins', 'demo'), 'demo');
  assert.equal(p.version, '2.0.0');
  assert.deepEqual(p.skills.map((s) => s.name).sort(), ['alpha', 'beta']);
  const { repo: r2 } = upstream({ manifestSkills: ['./skills/group/beta'] });
  assert.deepEqual(loadPluginDir(path.join(r2, 'plugins', 'demo'), 'demo').skills.map((s) => s.name), ['beta']);
});

test('loadPluginDir refuses a manifest skill path that escapes the plugin', () => {
  const { repo } = upstream({ manifestSkills: ['../../outside'] });
  assert.throws(() => loadPluginDir(path.join(repo, 'plugins', 'demo'), 'demo'), /outside the plugin/);
});

test('a fetched external plugin installs like a local one', () => {
  const { repo, sha } = upstream();
  const dir = fetchExternal({ name: 'demo', external: { type: 'git-subdir', url: pathToFileURL(repo).href, path: 'plugins/demo', sha } }, { workDir: tmp('dn-work-') });
  const plugin = loadPluginDir(dir, 'demo');
  const ctx = { home: tmp('dn-h-'), cwd: tmp('dn-c-') };
  const rows = installPlugins([plugin], { editors: ['claude-code'], scope: 'local', ctx });
  assert.equal(rows.length, 2);
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'beta', 'SKILL.md')));
});
