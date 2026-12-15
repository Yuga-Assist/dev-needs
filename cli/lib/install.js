import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { readJsonFile } from './json.js';
import { dirname, join, relative, isAbsolute, resolve } from 'node:path';
import { EDITORS, skillsDirFor, statePath } from './targets.js';

const norm = (p) => (process.platform === 'win32' ? resolve(p).toLowerCase() : resolve(p));

function readState(scope, ctx) {
  const p = statePath(scope, ctx);
  if (!existsSync(p)) return { version: 1, plugins: {} };
  const s = readJsonFile(p);
  return { version: 1, plugins: s.plugins ?? {} };
}

function writeState(scope, ctx, state) {
  const p = statePath(scope, ctx);
  if (Object.keys(state.plugins).length === 0) {
    rmSync(p, { force: true });
    return;
  }
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(state, null, 2) + '\n');
}

function isInside(baseDir, target) {
  const rel = relative(norm(baseDir), norm(target));
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
}

export function installPlugins(plugins, { editors, scope, ctx, dryRun = false, force = false }) {
  const rows = [];
  const state = readState(scope, ctx);
  const seen = new Set();
  for (const plugin of plugins) {
    const entry = state.plugins[plugin.name] ?? { version: plugin.version, editors: [], paths: [] };
    entry.version = plugin.version;
    for (const editor of editors) {
      if (!entry.editors.includes(editor)) entry.editors.push(editor);
      const dir = skillsDirFor(editor, scope, ctx);
      for (const skill of plugin.skills) {
        const dest = resolve(join(dir, skill.name));
        if (!isInside(dir, dest)) throw new Error(`${dest}: outside ${dir}; refusing to install`);
        const key = plugin.name + '\0' + norm(dest);
        if (seen.has(key)) continue;
        seen.add(key);
        const exists = existsSync(dest);
        const recorded = entry.paths.some((p) => norm(p) === norm(dest));
        const owner = recorded ? null : Object.entries(state.plugins).find(([n, e]) => n !== plugin.name && e.paths.some((p) => norm(p) === norm(dest)))?.[0];
        if (exists && !recorded && !force) {
          const reason = owner
            ? `already installed by ${owner}; a folder holds one skill of this name (--force to replace it; as Claude Code plugins both work, as /${owner}:${skill.name} and /${plugin.name}:${skill.name})`
            : 'exists, not installed by dev-needs (use --force to replace)';
          rows.push({ plugin: plugin.name, editor, dest, status: 'skipped', reason });
          continue;
        }
        if (dryRun) {
          rows.push({ plugin: plugin.name, editor, dest, status: 'planned' });
          continue;
        }
        mkdirSync(dir, { recursive: true });
        rmSync(dest, { recursive: true, force: true });
        cpSync(skill.dir, dest, { recursive: true });
        if (owner) state.plugins[owner].paths = state.plugins[owner].paths.filter((p) => norm(p) !== norm(dest));
        if (!recorded) entry.paths.push(dest);
        rows.push({ plugin: plugin.name, editor, dest, status: exists ? 'updated' : 'installed' });
      }
    }
    state.plugins[plugin.name] = entry;
  }
  if (!dryRun) writeState(scope, ctx, state);
  return rows;
}

export function removePlugins(names, { scope, ctx }) {
  const state = readState(scope, ctx);
  const targets = names === 'all' ? Object.keys(state.plugins) : names;
  const skillDirs = EDITORS.map((e) => norm(skillsDirFor(e, scope, ctx)));
  const removed = [];
  for (const name of targets) {
    const entry = state.plugins[name];
    if (!entry) continue;
    for (const p of entry.paths) {
      if (!skillDirs.includes(norm(dirname(resolve(p))))) {
        console.warn(`skipped (not a skill folder under a dev-needs skills dir): ${p}`);
        continue;
      }
      if (existsSync(p)) {
        rmSync(p, { recursive: true, force: true });
        removed.push(p);
      }
    }
    delete state.plugins[name];
  }
  writeState(scope, ctx, state);
  return removed;
}
