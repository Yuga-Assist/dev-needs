// What `dev-needs install` can't do for the chosen plugins and editors, as
// warnings, so nobody assumes they got a hook, agent or MCP server they didn't.

const pluginRoute = (p) => `claude plugin install ${p}@dev-needs --scope project`;
const SQL_GUARDED = new Set(['oracle-db', 'postgres']);

export function installGaps(plugins, { editors, mcp, enabled = new Set() }) {
  const w = [];
  const onlyClaude = editors.length > 0 && editors.every((e) => e === 'claude-code');
  const usePlugin = [];
  for (const p of plugins) {
    if (onlyClaude && enabled.has(p.name)) continue;
    const route = pluginRoute(p.name);
    if (p.hooks?.length) {
      const guard = SQL_GUARDED.has(p.name) ? ' This includes the SQL guard, so database writes are NOT checked;' : '';
      w.push(`${p.name}: hooks (${p.hooks.join(', ')}) are not installed by this CLI.${guard} in Claude Code use: ${route}`);
    }
    if (p.agents?.length) {
      w.push(`${p.name}: agents (${p.agents.join(', ')}) are not installed by this CLI; in Claude Code use: ${route}`);
    }
    const servers = Object.keys(p.mcpServers ?? {});
    if (servers.length && !mcp) {
      w.push(`${p.name}: MCP server(s) ${servers.join(', ')} not set up; add --mcp to write them to ./.mcp.json (Claude Code format)`);
    }
    if (onlyClaude && !p.hooks?.length && !p.agents?.length) usePlugin.push(p.name);
  }
  if (usePlugin.length) {
    w.push(`for Claude Code, use the plugins instead (they also bring agents, hooks and MCP servers): ${usePlugin.join(', ')}; run claude plugin install <plugin>@dev-needs --scope project for each`);
  }
  const others = editors.filter((e) => e !== 'claude-code');
  if (mcp && others.length && plugins.some((p) => Object.keys(p.mcpServers ?? {}).length)) {
    w.push(`.mcp.json is read by Claude Code only; ${others.join(', ')} ${others.length > 1 ? 'need' : 'needs'} their own MCP config (copy the servers from ./.mcp.json)`);
  }
  return w;
}
