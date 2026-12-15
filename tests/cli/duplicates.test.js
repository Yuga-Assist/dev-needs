import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { enabledPlugins } from '../../cli/lib/claude-settings.js';
import { installPlugins } from '../../cli/lib/install.js';
import { installGaps } from '../../cli/lib/gaps.js';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { ROOT } from '../helpers/repo.js';

const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
const ctxWith = (settings, local) => {
  const cwd = tmp('dn-dup-c-');
  const home = tmp('dn-dup-h-');
  fs.mkdirSync(path.join(cwd, '.claude'), { recursive: true });
  if (settings) fs.writeFileSync(path.join(cwd, '.claude', 'settings.json'), JSON.stringify(settings));
  if (local) fs.writeFileSync(path.join(cwd, '.claude', 'settings.local.json'), JSON.stringify(local));
  return { cwd, home };
};
const cli = (args, ctx) => spawnSync(process.execPath, [path.join(ROOT, 'cli', 'bin', 'cli.js'), ...args], {
  encoding: 'utf8', cwd: ctx.cwd, env: { ...process.env, DEV_NEEDS_HOME: ctx.home },
});

// ── enabled Claude Code plugins ───────────────────────────────────────────────

test('enabledPlugins reads dev-needs plugins enabled in project settings (local wins)', () => {
  const ctx = ctxWith(
    { enabledPlugins: { 'dev-core@dev-needs': true, 'api@dev-needs': true, 'eng-standards@common-aidlc': true } },
    { enabledPlugins: { 'api@dev-needs': false, 'support@dev-needs': true } },
  );
  assert.deepEqual([...enabledPlugins('local', ctx)].sort(), ['dev-core', 'support']);
});

test('enabledPlugins: global scope reads ~/.claude/settings.json; missing or broken files mean none', () => {
  const ctx = ctxWith();
  fs.mkdirSync(path.join(ctx.home, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(ctx.home, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: { 'web-qa@dev-needs': true } }));
  assert.deepEqual([...enabledPlugins('global', ctx)], ['web-qa']);
  assert.deepEqual([...enabledPlugins('local', ctx)], []);
  fs.writeFileSync(path.join(ctx.cwd, '.claude', 'settings.json'), '{ not json');
  assert.deepEqual([...enabledPlugins('local', ctx)], []);
});

test('install skips copying for claude-code when the plugin is already enabled, and says so once', () => {
  const ctx = ctxWith({ enabledPlugins: { 'dev-core@dev-needs': true } });
  const r = cli(['install', 'dev-core', 'support', '--editors', 'claude-code'], ctx);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'code-review')), 'dev-core not copied');
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'log-analysis')), 'support copied');
  assert.equal(r.stdout.match(/already enabled as Claude Code plugins/g)?.length, 1);
  assert.match(r.stdout, /already enabled as Claude Code plugins in this project: dev-core/);
});

test('an enabled plugin is still copied for other editors', () => {
  const ctx = ctxWith({ enabledPlugins: { 'dev-core@dev-needs': true } });
  const r = cli(['install', 'dev-core', '--editors', 'claude-code,cursor'], ctx);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.agents', 'skills', 'code-review')));
  assert.ok(!fs.existsSync(path.join(ctx.cwd, '.claude', 'skills', 'code-review')));
});

// ── same skill name in two plugins ────────────────────────────────────────────

function fakePlugin(name, skill) {
  const dir = tmp(`dn-p-${name}-`);
  fs.mkdirSync(path.join(dir, skill));
  fs.writeFileSync(path.join(dir, skill, 'SKILL.md'), `---\nname: ${skill}\ndescription: from ${name}\n---\n`);
  return { name, version: '1.0.0', skills: [{ name: skill, dir: path.join(dir, skill) }] };
}

test('a skill folder owned by another plugin is skipped and the owner is named', () => {
  const ctx = { cwd: tmp('dn-c-'), home: tmp('dn-h-') };
  const rows = installPlugins([fakePlugin('dev-core', 'code-review'), fakePlugin('mattpocock-skills', 'code-review')], { editors: ['claude-code'], scope: 'local', ctx });
  const skipped = rows.find((r) => r.plugin === 'mattpocock-skills');
  assert.equal(skipped.status, 'skipped');
  assert.match(skipped.reason, /already installed by dev-core/);
  assert.match(skipped.reason, /\/mattpocock-skills:code-review/);
});

test('--force over another plugin\'s skill moves ownership, so removing the old owner keeps the folder', () => {
  const ctx = { cwd: tmp('dn-c-'), home: tmp('dn-h-') };
  installPlugins([fakePlugin('dev-core', 'code-review')], { editors: ['claude-code'], scope: 'local', ctx });
  installPlugins([fakePlugin('mattpocock-skills', 'code-review')], { editors: ['claude-code'], scope: 'local', ctx, force: true });
  const state = JSON.parse(fs.readFileSync(path.join(ctx.cwd, '.dev-needs', 'state.json'), 'utf8'));
  assert.equal(state.plugins['dev-core']?.paths?.length ?? 0, 0);
  assert.equal(state.plugins['mattpocock-skills'].paths.length, 1);
  assert.match(fs.readFileSync(path.join(ctx.cwd, '.claude', 'skills', 'code-review', 'SKILL.md'), 'utf8'), /from mattpocock-skills/);
});

// ── warnings ──────────────────────────────────────────────────────────────────

test('"use the plugins instead" is one line listing every plugin', () => {
  const cat = loadCatalog(ROOT);
  const pick = (n) => cat.find((p) => p.name === n);
  const w = installGaps([pick('dev-core'), pick('support'), pick('api')], { editors: ['claude-code'], mcp: false });
  const lines = w.filter((x) => /use the plugins instead/.test(x));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /dev-core, support, api/);
  assert.match(lines[0], /claude plugin install <plugin>@dev-needs --scope project/);
});

test('no warnings for plugins already enabled when installing only for claude-code', () => {
  const cat = loadCatalog(ROOT);
  const w = installGaps([cat.find((p) => p.name === 'postgres')], { editors: ['claude-code'], mcp: false, enabled: new Set(['postgres']) });
  assert.deepEqual(w, []);
});

// ── remove all ────────────────────────────────────────────────────────────────

test('remove all removes every recorded plugin', () => {
  const ctx = ctxWith();
  assert.equal(cli(['install', 'dev-core', 'support', '--editors', 'cursor'], ctx).status, 0);
  const r = cli(['remove', 'all', '--yes'], ctx);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!fs.existsSync(path.join(ctx.cwd, '.agents', 'skills', 'code-review')));
  assert.ok(!fs.existsSync(path.join(ctx.cwd, '.agents', 'skills', 'log-analysis')));
  assert.ok(!fs.existsSync(path.join(ctx.cwd, '.dev-needs', 'state.json')));
});

// ── package contents ──────────────────────────────────────────────────────────

test('package.json lists the files npx needs (no .gitignore fallback)', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  for (const f of ['cli/', 'plugins/', '.claude-plugin/']) assert.ok(pkg.files?.includes(f), `files must include ${f}`);
});
