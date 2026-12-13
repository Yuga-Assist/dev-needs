import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { installPlugins, removePlugins } from '../../cli/lib/install.js';
import { skillsDirFor, statePath } from '../../cli/lib/targets.js';
import { ROOT } from '../helpers/repo.js';

const cat = loadCatalog(ROOT);
const get = (n) => cat.find((p) => p.name === n);
function mk() {
  return { home: fs.mkdtempSync(path.join(os.tmpdir(), 'dn-h-')), cwd: fs.mkdtempSync(path.join(os.tmpdir(), 'dn-c-')) };
}
const readState = (ctx, scope = 'local') => JSON.parse(fs.readFileSync(statePath(scope, ctx), 'utf8'));

test('targets map editors and scopes', () => {
  const ctx = { home: '/h', cwd: '/c' };
  assert.equal(skillsDirFor('claude-code', 'local', ctx), path.join('/c', '.claude', 'skills'));
  assert.equal(skillsDirFor('cursor', 'global', ctx), path.join('/h', '.agents', 'skills'));
  assert.equal(statePath('local', ctx), path.join('/c', '.dev-needs', 'state.json'));
});

test('install creates skills, records state, is idempotent', () => {
  const ctx = mk();
  const opts = { editors: ['claude-code'], scope: 'local', ctx };
  const r1 = installPlugins([get('dev-core')], opts);
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'code-review', 'SKILL.md')));
  assert.ok(r1.every((r) => r.status === 'installed'));
  const r2 = installPlugins([get('dev-core')], opts);
  assert.ok(r2.length > 0 && r2.every((r) => r.status === 'updated'));
  const st = readState(ctx);
  assert.equal(st.version, 1);
  const paths = st.plugins['dev-core'].paths;
  assert.equal(new Set(paths).size, paths.length);
  assert.equal(paths.length, get('dev-core').skills.length);
  assert.ok(paths.every((p) => path.isAbsolute(p)));
});

test('cursor and windsurf share a dir without duplicates', () => {
  const ctx = mk();
  const r = installPlugins([get('dev-core')], { editors: ['cursor', 'windsurf'], scope: 'local', ctx });
  assert.equal(r.length, get('dev-core').skills.length);
  const st = readState(ctx);
  assert.equal(st.plugins['dev-core'].paths.length, get('dev-core').skills.length);
});

test('dryRun writes nothing', () => {
  const ctx = mk();
  const r = installPlugins([get('dev-core')], { editors: ['claude-code'], scope: 'local', ctx, dryRun: true });
  assert.ok(r.length > 0 && r.every((x) => x.status === 'planned'));
  assert.equal(fs.existsSync(path.join(ctx.cwd, '.claude')), false);
  assert.equal(fs.existsSync(statePath('local', ctx)), false);
});

test('remove deletes only the plugin skill folders', () => {
  const ctx = mk();
  const opts = { editors: ['claude-code'], scope: 'local', ctx };
  installPlugins([get('dev-core'), get('support')], opts);
  const mine = path.join(ctx.cwd, '.claude', 'skills', 'mine');
  fs.mkdirSync(mine, { recursive: true });
  fs.writeFileSync(path.join(mine, 'SKILL.md'), 'x');
  const removed = removePlugins(['dev-core'], { scope: 'local', ctx });
  assert.equal(removed.length, get('dev-core').skills.length);
  assert.equal(fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'code-review')), false);
  for (const s of get('support').skills) assert.ok(fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', s.name)));
  assert.ok(fs.existsSync(mine));
  const st = readState(ctx);
  assert.deepEqual(Object.keys(st.plugins), ['support']);
});

test('remove all deletes state file when empty', () => {
  const ctx = mk();
  installPlugins([get('dev-core')], { editors: ['claude-code'], scope: 'local', ctx });
  removePlugins('all', { scope: 'local', ctx });
  assert.equal(fs.existsSync(statePath('local', ctx)), false);
});

test('remove handles recorded paths in alternate separator forms', () => {
  const ctx = mk();
  installPlugins([get('dev-core')], { editors: ['claude-code'], scope: 'local', ctx });
  const st = readState(ctx);
  st.plugins['dev-core'].paths = st.plugins['dev-core'].paths.map((p) => {
    if (process.platform !== 'win32') return p.split(path.sep).join('/./');
    // forward slashes, upper-cased drive letter and an upper-cased folder segment
    const parts = p.split('\\');
    parts[0] = parts[0].toUpperCase();
    const i = parts.indexOf('.claude');
    parts[i] = parts[i].toUpperCase();
    return parts.join('/');
  });
  fs.writeFileSync(statePath('local', ctx), JSON.stringify(st));
  const removed = removePlugins(['dev-core'], { scope: 'local', ctx });
  assert.equal(removed.length, get('dev-core').skills.length);
  assert.equal(fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'code-review')), false);
});

test('install refuses a skill whose name escapes the skills dir', () => {
  const ctx = mk();
  const marker = path.join(ctx.cwd, '.claude', 'keep.txt');
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  fs.writeFileSync(marker, 'x');
  const src = path.join(ctx.home, 'src');
  fs.mkdirSync(src);
  for (const name of ['../../evil', '.']) {
    const bad = { name: 'bad', version: '1', description: '', dir: src, mcpServers: null, skills: [{ name, description: '', dir: src }] };
    assert.throws(() => installPlugins([bad], { editors: ['claude-code'], scope: 'local', ctx }), /outside/);
  }
  assert.ok(fs.existsSync(marker));
});

test('remove never touches paths outside the scope base', () => {
  const ctx = mk();
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'dn-o-'));
  fs.writeFileSync(path.join(outside, 'keep.txt'), 'x');
  fs.mkdirSync(path.dirname(statePath('local', ctx)), { recursive: true });
  fs.writeFileSync(statePath('local', ctx), JSON.stringify({ version: 1, plugins: { evil: { version: '1', editors: [], paths: [outside] } } }));
  const removed = removePlugins(['evil'], { scope: 'local', ctx });
  assert.deepEqual(removed, []);
  assert.ok(fs.existsSync(path.join(outside, 'keep.txt')));
});

test('install does not clobber a user-owned skill folder; force replaces and records it', () => {
  const ctx = mk();
  const mine = path.join(ctx.cwd, '.claude', 'skills', 'code-review');
  fs.mkdirSync(mine, { recursive: true });
  fs.writeFileSync(path.join(mine, 'SKILL.md'), 'MY OWN SKILL');
  const opts = { editors: ['claude-code'], scope: 'local', ctx };
  const rows = installPlugins([get('dev-core')], opts);
  const row = rows.find((r) => r.dest === mine);
  assert.equal(row.status, 'skipped');
  assert.match(row.reason, /not installed by dev-needs/);
  assert.equal(fs.readFileSync(path.join(mine, 'SKILL.md'), 'utf8'), 'MY OWN SKILL');
  assert.ok(!readState(ctx).plugins['dev-core'].paths.includes(mine));
  removePlugins(['dev-core'], { scope: 'local', ctx });
  assert.equal(fs.readFileSync(path.join(mine, 'SKILL.md'), 'utf8'), 'MY OWN SKILL');
  const forced = installPlugins([get('dev-core')], { ...opts, force: true });
  assert.equal(forced.find((r) => r.dest === mine).status, 'updated');
  assert.notEqual(fs.readFileSync(path.join(mine, 'SKILL.md'), 'utf8'), 'MY OWN SKILL');
  assert.ok(readState(ctx).plugins['dev-core'].paths.includes(mine));
});

test('remove ignores recorded paths that are not skill folders', () => {
  const ctx = mk();
  const src = path.join(ctx.cwd, 'src');
  fs.mkdirSync(src);
  fs.writeFileSync(path.join(src, 'a.js'), 'x');
  fs.mkdirSync(path.dirname(statePath('local', ctx)), { recursive: true });
  fs.writeFileSync(statePath('local', ctx), JSON.stringify({ version: 1, plugins: { evil: { version: '1', editors: [], paths: [src] } } }));
  const removed = removePlugins(['evil'], { scope: 'local', ctx });
  assert.deepEqual(removed, []);
  assert.ok(fs.existsSync(path.join(src, 'a.js')));
});
