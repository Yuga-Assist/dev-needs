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
  assert.deepEqual(ext.map((p) => p.name).sort(), ['herdr', 'mattpocock-skills', 'modern-web-guidance']);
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

// ── a plugin that is a single skill folder (SKILL.md at its root) ─────────────

function skillRepo() {
  const repo = tmp('dn-skill-');
  git(repo, 'init', '-q', '-b', 'fixture');
  git(repo, 'config', 'user.email', 't@example.com');
  git(repo, 'config', 'user.name', 't');
  git(repo, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  git(repo, 'config', 'uploadpack.allowFilter', 'true');
  fs.mkdirSync(path.join(repo, 'skills', 'herdr'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'skills', 'herdr', 'SKILL.md'), '---\nname: herdr\ndescription: Control Herdr. Use only when the user mentions Herdr.\n---\n\nbody\n');
  fs.mkdirSync(path.join(repo, 'src'), { recursive: true });
  fs.writeFileSync(path.join(repo, 'src', 'big.rs'), 'fn main() {}\n');
  fs.mkdirSync(path.join(repo, '.agents', 'skills', 'internal'), { recursive: true });
  fs.writeFileSync(path.join(repo, '.agents', 'skills', 'internal', 'SKILL.md'), '---\nname: internal\ndescription: not for users\n---\n');
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'test(fixture): add herdr skill');
  return { repo, sha: git(repo, 'rev-parse', 'HEAD') };
}

test('git-subdir fetch checks out only that folder', () => {
  const { repo, sha } = skillRepo();
  const work = tmp('dn-work-');
  const dir = fetchExternal({ name: 'herdr', external: { type: 'git-subdir', url: pathToFileURL(repo).href, path: 'skills/herdr', sha } }, { workDir: work });
  assert.ok(fs.existsSync(path.join(dir, 'SKILL.md')));
  assert.ok(!fs.existsSync(path.join(work, 'herdr', 'src')), 'src/ must not be checked out');
  assert.ok(!fs.existsSync(path.join(work, 'herdr', '.agents')), '.agents/ must not be checked out');
});

test('loadPluginDir reads a folder with SKILL.md at its root as one skill named after the plugin', () => {
  const { repo, sha } = skillRepo();
  const dir = fetchExternal({ name: 'herdr', external: { type: 'git-subdir', url: pathToFileURL(repo).href, path: 'skills/herdr', sha } }, { workDir: tmp('dn-work-') });
  const p = loadPluginDir(dir, 'herdr');
  assert.deepEqual(p.skills.map((s) => s.name), ['herdr']);
  assert.match(p.skills[0].description, /Control Herdr/);
});

test('a root-skill plugin installs as <skills dir>/<plugin name>', () => {
  const { repo, sha } = skillRepo();
  const dir = fetchExternal({ name: 'herdr', external: { type: 'git-subdir', url: pathToFileURL(repo).href, path: 'skills/herdr', sha } }, { workDir: tmp('dn-work-') });
  const ctx = { home: tmp('dn-h-'), cwd: tmp('dn-c-') };
  const rows = installPlugins([loadPluginDir(dir, 'herdr')], { editors: ['claude-code'], scope: 'local', ctx });
  assert.equal(rows.length, 1);
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'herdr', 'SKILL.md')));
});

test('git-subdir fetch still works when the server ignores partial-clone filters', () => {
  const { repo, sha } = skillRepo();
  git(repo, 'config', 'uploadpack.allowFilter', 'false');
  const dir = fetchExternal({ name: 'herdr', external: { type: 'git-subdir', url: pathToFileURL(repo).href, path: 'skills/herdr', sha } }, { workDir: tmp('dn-work-') });
  assert.ok(fs.existsSync(path.join(dir, 'SKILL.md')));
});

test('git-subdir fetch fails clearly when the folder is not in the pinned commit', () => {
  const { repo, sha } = skillRepo();
  assert.throws(
    () => fetchExternal({ name: 'herdr', external: { type: 'git-subdir', url: pathToFileURL(repo).href, path: 'skills/nope', sha } }, { workDir: tmp('dn-work-') }),
    /could not fetch herdr.*skills\/nope not found/,
  );
});

// ── a plugin whose skills carry their own guides and references ───────────────

function guidedRepo() {
  const repo = tmp('dn-guided-');
  git(repo, 'init', '-q', '-b', 'fixture');
  git(repo, 'config', 'user.email', 't@example.com');
  git(repo, 'config', 'user.name', 't');
  git(repo, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  fs.mkdirSync(path.join(repo, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(repo, '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'guided', version: '1.0.5' }));
  for (const [skill, extra] of [['web-guide', 'guides/css/layout.md'], ['ext-guide', 'references/storage.md']]) {
    fs.mkdirSync(path.join(repo, 'skills', skill, path.dirname(extra)), { recursive: true });
    fs.writeFileSync(path.join(repo, 'skills', skill, 'SKILL.md'), `---\nname: ${skill}\ndescription: ${skill} guidance. Use when testing.\n---\n`);
    fs.writeFileSync(path.join(repo, 'skills', skill, extra), '# a guide\n');
  }
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '-m', 'test(fixture): add guided plugin');
  return { repo, sha: git(repo, 'rev-parse', 'HEAD') };
}

test('a repo-root plugin with several skills lists only the skill folders, and install copies their guides', () => {
  const { repo, sha } = guidedRepo();
  const dir = fetchExternal({ name: 'guided', external: { type: 'url', url: pathToFileURL(repo).href, sha } }, { workDir: tmp('dn-work-') });
  const p = loadPluginDir(dir, 'guided');
  assert.equal(p.version, '1.0.5');
  assert.deepEqual(p.skills.map((s) => s.name), ['ext-guide', 'web-guide']);
  const ctx = { home: tmp('dn-h-'), cwd: tmp('dn-c-') };
  installPlugins([p], { editors: ['cursor'], scope: 'local', ctx });
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.agents', 'skills', 'web-guide', 'guides', 'css', 'layout.md')), 'guides/ copied with the skill');
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.agents', 'skills', 'ext-guide', 'references', 'storage.md')), 'references/ copied with the skill');
});
