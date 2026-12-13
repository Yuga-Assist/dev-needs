import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PLUGINS_DIR, pluginDirs } from './helpers/repo.js';
import { parseFrontmatter } from '../cli/lib/frontmatter.js';

function skillFiles(plugin) {
  const dir = join(PLUGINS_DIR, plugin, 'skills');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => statSync(join(dir, n)).isDirectory())
    .map((n) => ({ folder: n, file: join(dir, n, 'SKILL.md') }))
    .filter((s) => existsSync(s.file));
}

test('plugins/ contains plugins', () => {
  assert.ok(pluginDirs().length > 0, 'no plugin folders found under plugins/');
});

test('each plugin has at least one skills/*/SKILL.md', () => {
  for (const p of pluginDirs()) {
    assert.ok(skillFiles(p).length > 0, `${p}: no skills/*/SKILL.md found`);
  }
});

test('each SKILL.md has name equal to folder and a description of 1..1024 chars', () => {
  for (const p of pluginDirs()) {
    for (const { folder, file } of skillFiles(p)) {
      const { data } = parseFrontmatter(readFileSync(file, 'utf8'));
      const id = `${p}/${folder}`;
      assert.equal(data.name, folder, `${id}: frontmatter name must equal folder name`);
      assert.ok(data.description && data.description.trim().length > 0, `${id}: description is empty`);
      assert.ok(data.description.length <= 1024, `${id}: description is ${data.description.length} chars (max 1024)`);
    }
  }
});

test('no two plugins define the same skill name', () => {
  const seen = new Map();
  for (const p of pluginDirs()) {
    for (const { folder, file } of skillFiles(p)) {
      const { data } = parseFrontmatter(readFileSync(file, 'utf8'));
      const name = data.name ?? folder;
      assert.ok(!seen.has(name), `skill "${name}" defined in both ${seen.get(name)} and ${p}`);
      seen.set(name, p);
    }
  }
});
