import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PLUGINS_DIR, readJson } from './helpers/repo.js';
import { parseFrontmatter } from '../cli/lib/frontmatter.js';
import { buildCatalog } from '../scripts/readme-catalog.mjs';
import { ROOT } from './helpers/repo.js';

const P = join(PLUGINS_DIR, 'web-qa');
const SERVER = 'chrome-devtools';
const TOOL_PREFIX = `mcp__plugin_web-qa_${SERVER}__`;

test('web-qa ships the Chrome DevTools MCP server, pinned, isolated, without telemetry', () => {
  const s = readJson(join(P, '.mcp.json'), 'web-qa/.mcp.json').mcpServers[SERVER];
  assert.equal(s.command, 'npx');
  assert.deepEqual(s.args, [
    '-y', 'chrome-devtools-mcp@1.16.0',
    '--isolated',
    '--headless=${DEV_NEEDS_CHROME_HEADLESS:-false}',
    '--no-usage-statistics',
    '--no-performance-crux',
  ]);
  assert.equal(s.env?.CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS, '1');
  assert.equal(s.env?.CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS, '1');
});

test('qa-verifier agent exists, is tagged to the Chrome DevTools tools, and cannot edit code', () => {
  const file = join(P, 'agents', 'qa-verifier.md');
  assert.ok(existsSync(file), 'plugins/web-qa/agents/qa-verifier.md missing');
  const { data, body } = parseFrontmatter(readFileSync(file, 'utf8'));
  assert.equal(data.name, 'qa-verifier');
  assert.ok(data.description && data.description.length <= 1024);
  assert.match(data.description, /Use (when|after|for)/i);
  const tools = String(data.tools).split(',').map((t) => t.trim());
  for (const t of ['navigate_page', 'take_snapshot', 'take_screenshot', 'list_console_messages', 'list_network_requests', 'lighthouse_audit', 'performance_start_trace']) {
    assert.ok(tools.includes(TOOL_PREFIX + t), `agent tools must include ${TOOL_PREFIX + t}`);
  }
  for (const t of ['Edit', 'Write', 'NotebookEdit']) assert.ok(!tools.includes(t), `agent must not have ${t}`);
  assert.ok(tools.includes('Read'));
  assert.match(body, /browser-verification/, 'agent body should point at the browser-verification skill');
});

test('browser-verification skill names the MCP tools it relies on', () => {
  const { data, body } = parseFrontmatter(readFileSync(join(P, 'skills', 'browser-verification', 'SKILL.md'), 'utf8'));
  assert.equal(data.name, 'browser-verification');
  assert.match(data.description, /Use when/);
  for (const t of ['list_console_messages', 'list_network_requests', 'take_snapshot', 'lighthouse_audit']) assert.match(body, new RegExp(t));
});

test('README catalog lists the web-qa agent and its MCP server', () => {
  const md = buildCatalog(ROOT);
  assert.match(md, /### `web-qa`/);
  assert.match(md, /`qa-verifier`/);
  assert.match(md, /chrome-devtools-mcp@1\.16\.0/);
});
