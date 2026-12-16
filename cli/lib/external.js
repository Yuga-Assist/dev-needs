// Fetch and read plugins that live in another GitHub repo (marketplace
// entries with a "url" or "git-subdir" source), pinned to one commit.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import { readJsonFile as readJson } from './json.js';
import { parseFrontmatter } from './frontmatter.js';
import { readParts } from './parts.js';

const NAME_RE = /^[a-z0-9][a-z0-9-]*$/;

const inside = (root, p) => {
  const rel = relative(resolve(root), resolve(p));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

// Shallow-fetch exactly the pinned commit into workDir/<name> and return the
// plugin's folder (the repo root, or the git-subdir path inside it).
export function fetchExternal(plugin, { workDir }) {
  const { url, sha, path } = plugin.external;
  const repo = join(workDir, plugin.name);
  mkdirSync(repo, { recursive: true });
  const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const fail = (e) => new Error(`could not fetch ${plugin.name} from ${url} at ${sha.slice(0, 7)}: ${String(e.stderr || e.message).trim()}`);
  const fullFetch = () => {
    git('init', '-q');
    git('fetch', '-q', '--depth', '1', url, sha);
    git('-c', 'advice.detachedHead=false', 'checkout', '-q', 'FETCH_HEAD');
  };
  try {
    if (path) {
      // The plugin is one folder of a big repo: ask the server for the commit
      // without file contents, and check out just that folder, so only its
      // files are downloaded. Servers or git versions that can't do that fall
      // back to a plain shallow fetch below.
      try {
        git('init', '-q');
        git('sparse-checkout', 'set', '--cone', path);
        git('fetch', '-q', '--depth', '1', '--filter=blob:none', url, sha);
        git('-c', 'advice.detachedHead=false', 'checkout', '-q', 'FETCH_HEAD');
      } catch {
        rmSync(repo, { recursive: true, force: true });
        mkdirSync(repo, { recursive: true });
        fullFetch();
      }
    } else {
      fullFetch();
    }
  } catch (e) {
    throw fail(e);
  }
  const head = git('rev-parse', 'HEAD');
  if (head !== sha) throw new Error(`could not fetch ${plugin.name}: got ${head}, expected ${sha}`);
  const dir = path ? join(repo, path) : repo;
  if (!inside(repo, dir) || !existsSync(dir)) throw new Error(`could not fetch ${plugin.name}: ${path} not found in the repo`);
  return dir;
}

function skillDirs(pluginDir, manifest) {
  if (Array.isArray(manifest.skills)) {
    return manifest.skills.map((s) => {
      const d = resolve(pluginDir, String(s));
      if (!inside(pluginDir, d)) throw new Error(`${pluginDir}: skill path "${s}" is outside the plugin`);
      return d;
    });
  }
  // No list: every folder under skills/ (at any depth) that holds a SKILL.md.
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const n of readdirSync(d).sort()) {
      const p = join(d, n);
      if (!statSync(p).isDirectory()) continue;
      if (existsSync(join(p, 'SKILL.md'))) out.push(p);
      else walk(p);
    }
  };
  walk(join(pluginDir, 'skills'));
  return out;
}

// Read a fetched plugin into the same shape loadCatalog returns. Skills are
// named after their folder, which is how they're installed.
export function loadPluginDir(pluginDir, name) {
  const manifestPath = join(pluginDir, '.claude-plugin', 'plugin.json');
  const manifest = existsSync(manifestPath) ? readJson(manifestPath) : {};
  // A folder with SKILL.md at its root is one skill, named after the plugin.
  const rootSkill = existsSync(join(pluginDir, 'SKILL.md')) && !existsSync(join(pluginDir, 'skills'));
  const skills = (rootSkill ? [pluginDir] : skillDirs(pluginDir, manifest))
    .filter((d) => existsSync(join(d, 'SKILL.md')))
    .map((dir) => {
      const folder = rootSkill ? name : basename(dir);
      if (!NAME_RE.test(folder)) throw new Error(`${dir}: skill folder "${folder}" must match ${NAME_RE}`);
      const { data } = parseFrontmatter(readFileSync(join(dir, 'SKILL.md'), 'utf8'));
      return { name: folder, description: data.description || '', dir };
    });
  const mcpPath = join(pluginDir, '.mcp.json');
  return {
    name,
    version: manifest.version ?? '0.0.0',
    description: manifest.description ?? '',
    dir: pluginDir,
    skills,
    ...readParts(pluginDir),
    mcpServers: existsSync(mcpPath) ? readJson(mcpPath).mcpServers ?? null : null,
  };
}
