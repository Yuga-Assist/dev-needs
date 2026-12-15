import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { loadCatalog } from '../../cli/lib/catalog.js';
import { readParts } from '../../cli/lib/parts.js';
import { installGaps } from '../../cli/lib/gaps.js';
import { ROOT } from '../helpers/repo.js';

const cat = () => loadCatalog(ROOT);
const byName = (n) => cat().find((p) => p.name === n);

test('catalog reports agents and hooks per plugin', () => {
  assert.deepEqual(byName('web-qa').agents, ['qa-verifier']);
  assert.deepEqual(byName('web-qa').hooks, []);
  assert.deepEqual(byName('postgres').hooks, ['PreToolUse']);
  assert.deepEqual(byName('oracle-db').hooks, ['PreToolUse']);
  assert.deepEqual(byName('dev-core').agents, []);
  assert.deepEqual(byName('mattpocock-skills').agents, [], 'external: unknown until fetched');
});

test('readParts reads agents and hook events from a plugin folder', () => {
  assert.deepEqual(readParts(join(ROOT, 'plugins', 'postgres')), { agents: [], hooks: ['PreToolUse'] });
  assert.deepEqual(readParts(join(ROOT, 'plugins', 'web-qa')), { agents: ['qa-verifier'], hooks: [] });
});

test('installGaps: hooks are never installed by the CLI; says which plugin and how to get them', () => {
  const w = installGaps([byName('postgres')], { editors: ['cursor'], mcp: false });
  assert.ok(w.some((x) => /postgres: hooks \(PreToolUse\) are not installed/.test(x) && /claude plugin install postgres@dev-needs/.test(x)));
});

test('installGaps: SQL guard is named when a database plugin is installed with --mcp', () => {
  const w = installGaps([byName('postgres')], { editors: ['cursor'], mcp: true });
  assert.ok(w.some((x) => /SQL guard/.test(x)));
});

test('installGaps: agents are not installed', () => {
  const w = installGaps([byName('web-qa')], { editors: ['cursor'], mcp: false });
  assert.ok(w.some((x) => /web-qa: agents \(qa-verifier\) are not installed/.test(x)));
});

test('installGaps: MCP servers skipped without --mcp', () => {
  const w = installGaps([byName('web-qa')], { editors: ['claude-code'], mcp: false });
  assert.ok(w.some((x) => /web-qa: MCP server\(s\) chrome-devtools not set up; add --mcp/.test(x)));
});

test('installGaps: --mcp only helps Claude Code', () => {
  const w = installGaps([byName('web-qa')], { editors: ['cursor', 'windsurf'], mcp: true });
  assert.ok(w.some((x) => /\.mcp\.json is read by Claude Code only/.test(x) && /cursor, windsurf/.test(x)));
});

test('installGaps: Claude Code users are pointed at the plugin route', () => {
  const w = installGaps([byName('dev-core')], { editors: ['claude-code'], mcp: false });
  assert.ok(w.some((x) => /use the plugin instead: claude plugin install dev-core@dev-needs/.test(x)));
});

test('installGaps: plain skills-only plugin for another editor → no warnings', () => {
  assert.deepEqual(installGaps([byName('dev-core')], { editors: ['cursor'], mcp: false }), []);
});

test('list shows agents and hooks', () => {
  const r = spawnSync(process.execPath, [join(ROOT, 'cli', 'bin', 'cli.js'), 'list'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /agent: qa-verifier/);
  assert.match(r.stdout, /hook:  PreToolUse/);
});

test('install --dry-run prints the gaps as warnings', () => {
  const r = spawnSync(process.execPath, [join(ROOT, 'cli', 'bin', 'cli.js'), 'install', 'postgres', '--editors', 'cursor', '--dry-run'], {
    encoding: 'utf8', cwd: ROOT, env: { ...process.env, DEV_NEEDS_HOME: ROOT },
  });
  assert.equal(r.status, 0);
  assert.match(r.stdout + r.stderr, /warning: postgres: hooks \(PreToolUse\) are not installed/);
});
