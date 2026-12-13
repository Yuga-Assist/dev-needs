import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function mergeProjectMcp(plugins, { cwd, dryRun = false }) {
  const path = join(cwd, '.mcp.json');
  let doc = {};
  if (existsSync(path)) {
    try {
      doc = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
    } catch {
      throw new Error(`${path} is not valid JSON; not modified`);
    }
    if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
      throw new Error(`${path} is not valid JSON; not modified`);
    }
  }
  if ('mcpServers' in doc) {
    const m = doc.mcpServers;
    if (m === null || typeof m !== 'object' || Array.isArray(m)) {
      throw new Error(`${path}: mcpServers is not an object; not modified`);
    }
  }
  const servers = doc.mcpServers ?? {};
  const added = [];
  const skipped = [];
  for (const plugin of plugins) {
    for (const [name, cfg] of Object.entries(plugin.mcpServers ?? {})) {
      if (Object.hasOwn(servers, name) || added.includes(name)) {
        skipped.push(name);
      } else {
        servers[name] = cfg;
        added.push(name);
      }
    }
  }
  if (added.length && !dryRun) {
    doc.mcpServers = servers;
    writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
  }
  return { path, added, skipped };
}
