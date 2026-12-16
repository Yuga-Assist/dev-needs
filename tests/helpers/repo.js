import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PLUGINS_DIR = join(ROOT, 'plugins');
export const MARKETPLACE_PATH = join(ROOT, '.claude-plugin', 'marketplace.json');

export const EXPECTED_PLUGINS = [
  'dev-core', 'support', 'productivity', 'platform-dev', 'oracle-db', 'postgres', 'api', 'web-qa',
  'mattpocock-skills', 'herdr', 'modern-web-guidance',
];

export function readJson(path, label = path) {
  assert.ok(existsSync(path), `${label} does not exist`);
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    assert.fail(`${label} is not valid JSON: ${e.message}`);
  }
}

export function readMarketplace() {
  return readJson(MARKETPLACE_PATH, '.claude-plugin/marketplace.json');
}

export function pluginDirs() {
  assert.ok(existsSync(PLUGINS_DIR), 'plugins/ directory does not exist');
  return readdirSync(PLUGINS_DIR)
    .filter((n) => statSync(join(PLUGINS_DIR, n)).isDirectory())
    .sort();
}
