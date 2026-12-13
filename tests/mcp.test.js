import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { PLUGINS_DIR, pluginDirs, readJson } from './helpers/repo.js';

const CRED_URI = /:\/\/[^\s:@\/]+:[^\s@\/]+@/;

function mcpFiles() {
  return pluginDirs()
    .map((p) => ({ plugin: p, path: join(PLUGINS_DIR, p, '.mcp.json') }))
    .filter((f) => existsSync(f.path));
}

function* strings(v, key = '$') {
  if (typeof v === 'string') yield [key, v];
  else if (Array.isArray(v)) for (const [i, x] of v.entries()) yield* strings(x, `${key}[${i}]`);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* strings(x, `${key}.${k}`);
}

test('each .mcp.json parses and has an mcpServers object', () => {
  for (const { plugin, path } of mcpFiles()) {
    const cfg = readJson(path, `${plugin}/.mcp.json`);
    assert.ok(cfg.mcpServers && typeof cfg.mcpServers === 'object' && !Array.isArray(cfg.mcpServers),
      `${plugin}: mcpServers must be an object`);
  }
});

test('no .mcp.json contains a URI with user and password', () => {
  for (const { plugin, path } of mcpFiles()) {
    for (const [key, s] of strings(readJson(path, `${plugin}/.mcp.json`))) {
      assert.ok(!CRED_URI.test(s), `${plugin}: string embeds credentials in a URI (at ${key})`);
    }
  }
});

test('postgres plugin server matches the expected config', () => {
  const path = join(PLUGINS_DIR, 'postgres', '.mcp.json');
  assert.ok(existsSync(path), 'plugins/postgres/.mcp.json does not exist');
  assert.deepEqual(readJson(path, 'postgres/.mcp.json').mcpServers.postgres, {
    command: 'uvx',
    args: ['postgres-mcp==0.3.0', '--access-mode=${POSTGRES_MCP_ACCESS_MODE:-restricted}'],
    env: { DATABASE_URI: '${DATABASE_URI}' },
  });
});

test('oracle-db plugin server matches the expected config', () => {
  const path = join(PLUGINS_DIR, 'oracle-db', '.mcp.json');
  assert.ok(existsSync(path), 'plugins/oracle-db/.mcp.json does not exist');
  assert.deepEqual(readJson(path, 'oracle-db/.mcp.json').mcpServers.sqlcl, {
    command: '${SQLCL_PATH:-sql}',
    args: ['-R', '${SQLCL_RESTRICT:-4}', '-mcp'],
  });
});
