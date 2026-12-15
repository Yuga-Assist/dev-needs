import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { readJsonFile as readJson } from './json.js';
import { parseFrontmatter } from './frontmatter.js';
import { readParts } from './parts.js';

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

const GITHUB_URL = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\.git$/;
const SHA = /^[0-9a-f]{40}$/;

// An external plugin lives in another GitHub repo, pinned to one commit.
export function validateExternalSource(name, src) {
  if (!src || !['url', 'git-subdir'].includes(src.source)) throw new Error(`plugin "${name}": unsupported source type "${src?.source}"`);
  if (typeof src.url !== 'string' || !GITHUB_URL.test(src.url)) throw new Error(`plugin "${name}": source url must be an https GitHub .git URL`);
  if (typeof src.sha !== 'string' || !SHA.test(src.sha)) throw new Error(`plugin "${name}": source must be pinned to a full commit sha`);
  if (src.source === 'git-subdir') {
    const p = src.path;
    if (typeof p !== 'string' || !p || isAbsolute(p) || /^[\\/]/.test(p) || p.split(/[\\/]/).includes('..')) {
      throw new Error(`plugin "${name}": invalid source path "${p}"`);
    }
  }
  return { type: src.source, url: src.url, sha: src.sha, path: src.source === 'git-subdir' ? src.path : undefined };
}

export function loadCatalog(rootDir) {
  const mp = readJson(join(rootDir, '.claude-plugin', 'marketplace.json'));
  return mp.plugins.map((entry) => {
    const src = entry.source;
    if (src && typeof src === 'object') {
      if (!NAME_RE.test(entry.name ?? '')) throw new Error(`invalid plugin name "${entry.name}"`);
      return {
        name: entry.name,
        version: entry.version ?? '0.0.0',
        description: entry.description ?? '',
        dir: null,
        external: validateExternalSource(entry.name, src),
        skills: [],
        agents: [],
        hooks: [],
        mcpServers: null,
      };
    }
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
      ...readParts(dir),
      mcpServers,
    };
  });
}

// Plugin names from the command line: "all" (any case) means every plugin in
// the catalog; otherwise each name once, in the order given.
export function resolvePluginNames(names, catalog) {
  if (names.some((n) => n.toLowerCase() === 'all')) return catalog.map((p) => p.name);
  const unique = [...new Set(names)];
  const unknown = unique.filter((n) => !catalog.some((p) => p.name === n));
  if (unknown.length) {
    throw new Error(`Unknown plugin(s): ${unknown.join(', ')}. Valid: ${catalog.map((p) => p.name).join(', ')}, all`);
  }
  return unique;
}
