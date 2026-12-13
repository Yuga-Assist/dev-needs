import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { readJsonFile as readJson } from './json.js';
import { parseFrontmatter } from './frontmatter.js';

const NAME_RE = /^[a-z0-9][a-z0-9-]*$/;

function loadSkills(pluginDir) {
  const skillsDir = join(pluginDir, 'skills');
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir)
    .filter((n) => existsSync(join(skillsDir, n, 'SKILL.md')))
    .sort()
    .map((n) => {
      const dir = join(skillsDir, n);
      const { data } = parseFrontmatter(readFileSync(join(dir, 'SKILL.md'), 'utf8'));
      const name = data.name || n;
      if (!NAME_RE.test(name) || name !== n) {
        throw new Error(`${dir}: skill name "${name}" must match folder "${n}" and ${NAME_RE}`);
      }
      return { name, description: data.description || '', dir };
    });
}

export function loadCatalog(rootDir) {
  const mp = readJson(join(rootDir, '.claude-plugin', 'marketplace.json'));
  return mp.plugins.map((entry) => {
    const src = entry.source;
    if (typeof src !== 'string' || !src.startsWith('./') || src.split(/[\\/]/).includes('..')) {
      throw new Error(`plugin "${entry.name}": invalid source "${src}"`);
    }
    const dir = resolve(rootDir, src);
    const rel = relative(resolve(rootDir), dir);
    if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`plugin "${entry.name}": source escapes root`);
    const manifest = readJson(join(dir, '.claude-plugin', 'plugin.json'));
    const mcpPath = join(dir, '.mcp.json');
    const mcpServers = existsSync(mcpPath) ? readJson(mcpPath).mcpServers ?? null : null;
    const pname = manifest.name ?? entry.name;
    if (!NAME_RE.test(pname)) throw new Error(`invalid plugin name "${pname}"`);
    return {
      name: pname,
      version: manifest.version ?? entry.version ?? '0.0.0',
      description: manifest.description ?? entry.description ?? '',
      dir,
      skills: loadSkills(dir),
      mcpServers,
    };
  });
}
