// dev-needs plugins already enabled as Claude Code plugins. For Claude Code
// those already provide the skills (plus agents, hooks and MCP servers), so
// copying the skills too would make every skill appear twice.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MARKETPLACE = 'dev-needs';

function readEnabled(file) {
  if (!existsSync(file)) return {};
  try {
    const j = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
    return j && typeof j.enabledPlugins === 'object' && j.enabledPlugins ? j.enabledPlugins : {};
  } catch {
    return {};
  }
}

// Set of plugin names enabled for the scope. Local scope reads the project's
// .claude/settings.json then .claude/settings.local.json (later wins);
// global scope reads ~/.claude/settings.json.
export function enabledPlugins(scope, ctx) {
  const files = scope === 'global'
    ? [join(ctx.home, '.claude', 'settings.json')]
    : [join(ctx.cwd, '.claude', 'settings.json'), join(ctx.cwd, '.claude', 'settings.local.json')];
  const merged = Object.assign({}, ...files.map(readEnabled));
  const out = new Set();
  for (const [id, on] of Object.entries(merged)) {
    const at = id.lastIndexOf('@');
    if (on === true && at > 0 && id.slice(at + 1) === MARKETPLACE) out.add(id.slice(0, at));
  }
  return out;
}
