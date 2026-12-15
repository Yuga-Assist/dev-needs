import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { statusReport } from '../../cli/lib/status.js';
import { ROOT } from '../helpers/repo.js';

const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));
const cli = (args, ctx) => spawnSync(process.execPath, [path.join(ROOT, 'cli', 'bin', 'cli.js'), ...args], {
  encoding: 'utf8', cwd: ctx.cwd, env: { ...process.env, DEV_NEEDS_HOME: ctx.home, NO_COLOR: '1', FORCE_COLOR: '0' },
});

test('statusReport: nothing anywhere', () => {
  assert.deepEqual(statusReport({ scope: 'local', copied: {}, enabled: new Set() }), [
    'Copied by the installer (local): none',
    'Enabled as Claude Code plugins (project): none',
  ]);
});

test('statusReport: copied plugins listed with editors and skill count; enabled plugins listed', () => {
  const lines = statusReport({
    scope: 'local',
    copied: { support: { version: '1.0.0', editors: ['cursor'], paths: ['a', 'b', 'c'] } },
    enabled: new Set(['dev-core', 'postgres']),
  });
  assert.equal(lines[0], 'Copied by the installer (local):');
  assert.equal(lines[1], '  support@1.0.0  editors: cursor  skills: 3');
  assert.equal(lines[2], 'Enabled as Claude Code plugins (project): dev-core, postgres');
});

test('statusReport: a plugin both copied for claude-code and enabled is flagged as a duplicate', () => {
  const lines = statusReport({
    scope: 'local',
    copied: { 'dev-core': { version: '1.0.0', editors: ['claude-code'], paths: ['x'] } },
    enabled: new Set(['dev-core']),
  });
  assert.ok(lines.some((l) => /dev-core.*duplicate.*remove dev-core/.test(l)), lines.join('\n'));
});

test('statusReport: copied for another editor only is not a duplicate', () => {
  const lines = statusReport({
    scope: 'local',
    copied: { 'dev-core': { version: '1.0.0', editors: ['cursor'], paths: ['x'] } },
    enabled: new Set(['dev-core']),
  });
  assert.ok(!lines.some((l) => /duplicate/.test(l)));
});

test('statusReport: global scope says user', () => {
  assert.deepEqual(statusReport({ scope: 'global', copied: {}, enabled: new Set() }), [
    'Copied by the installer (global): none',
    'Enabled as Claude Code plugins (user): none',
  ]);
});

test('status command shows enabled plugins from the project settings', () => {
  const ctx = { cwd: tmp('dn-st-c-'), home: tmp('dn-st-h-') };
  fs.mkdirSync(path.join(ctx.cwd, '.claude'));
  fs.writeFileSync(path.join(ctx.cwd, '.claude', 'settings.json'), JSON.stringify({ enabledPlugins: { 'dev-core@dev-needs': true, 'eng-standards@common-aidlc': true } }));
  const r = cli(['status'], ctx);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Copied by the installer \(local\): none/);
  assert.match(r.stdout, /Enabled as Claude Code plugins \(project\): dev-core/);
});
