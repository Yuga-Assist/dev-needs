// The parts of a plugin the npx installer can't copy into other editors:
// subagents (agents/*.md) and hooks (hooks/hooks.json events).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from './frontmatter.js';

export function readParts(pluginDir) {
  const agentsDir = join(pluginDir, 'agents');
  const agents = existsSync(agentsDir)
    ? readdirSync(agentsDir).filter((f) => f.endsWith('.md')).sort().map((f) => {
        const { data } = parseFrontmatter(readFileSync(join(agentsDir, f), 'utf8'));
        return data.name || f.replace(/\.md$/, '');
      })
    : [];
  const hooksFile = join(pluginDir, 'hooks', 'hooks.json');
  let hooks = [];
  if (existsSync(hooksFile)) {
    try {
      const cfg = JSON.parse(readFileSync(hooksFile, 'utf8').replace(/^﻿/, ''));
      hooks = Object.keys(cfg.hooks ?? {}).sort();
    } catch {
      throw new Error(`${hooksFile}: invalid JSON`);
    }
  }
  return { agents, hooks };
}
