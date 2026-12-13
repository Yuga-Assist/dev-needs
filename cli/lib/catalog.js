import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from './frontmatter.js';

function readJson(p) {
  return JSON.parse(readFileSync(p, 'utf8'));
}

function loadSkills(pluginDir) {
  const skillsDir = join(pluginDir, 'skills');
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir)
    .filter((n) => existsSync(join(skillsDir, n, 'SKILL.md')))
    .sort()
    .map((n) => {
      const dir = join(skillsDir, n);
      const { data } = parseFrontmatter(readFileSync(join(dir, 'SKILL.md'), 'utf8'));
      return { name: data.name || n, description: data.description || '', dir };
    });
}

export function loadCatalog(rootDir) {
  const mp = readJson(join(rootDir, '.claude-plugin', 'marketplace.json'));
  return mp.plugins.map((entry) => {
    const dir = join(rootDir, entry.source);
    const manifest = readJson(join(dir, '.claude-plugin', 'plugin.json'));
    const mcpPath = join(dir, '.mcp.json');
    const mcpServers = existsSync(mcpPath) ? readJson(mcpPath).mcpServers ?? null : null;
    return {
      name: manifest.name ?? entry.name,
      version: manifest.version ?? entry.version ?? '0.0.0',
      description: manifest.description ?? entry.description ?? '',
      dir,
      skills: loadSkills(dir),
      mcpServers,
    };
  });
}
