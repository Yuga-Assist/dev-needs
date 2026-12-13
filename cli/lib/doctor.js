const VAR_RE = /\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}/g;

export function expandVars(str, env) {
  const missing = [];
  const value = String(str).replace(VAR_RE, (_, name, def) => {
    const v = env[name];
    if (v !== undefined && (v !== '' || def !== undefined)) return v;
    if (def !== undefined) return def;
    if (!missing.includes(name)) missing.push(name);
    return '';
  });
  return { value, missing };
}

function commandFix(original, cmd) {
  const base = cmd.replace(/\\/g, '/').split('/').pop().replace(/\.exe$/i, '');
  if (base === 'uvx') return 'install uv: https://docs.astral.sh/uv/getting-started/installation/';
  if (base === 'sql' || /SQLCL_PATH/.test(original)) {
    return 'install Oracle SQLcl 25.2+ (and JRE 17/21) or set SQLCL_PATH to the sql executable';
  }
  return `install ${cmd} or add it to PATH`;
}

export function mergeSettingsEnv(base, ...settings) {
  const out = { ...base };
  for (const s of settings) {
    const env = s && typeof s === 'object' ? s.env : null;
    if (!env || typeof env !== 'object' || Array.isArray(env)) continue;
    for (const [k, v] of Object.entries(env)) out[k] = String(v);
  }
  return out;
}

export function checkPlugin(plugin, { env, which }) {
  const servers = plugin.mcpServers ? Object.values(plugin.mcpServers) : [];
  if (servers.length === 0) return [{ check: 'no MCP servers', ok: true }];
  const results = [];
  const reported = new Set();
  for (const server of servers) {
    const { value: cmd } = expandVars(server.command, env);
    if (which(cmd)) results.push({ check: `${cmd} found`, ok: true });
    else results.push({ check: `${cmd} not found`, ok: false, fix: commandFix(server.command, cmd) });

    const strings = [server.command, ...(server.args ?? []), ...Object.values(server.env ?? {})];
    for (const s of strings) {
      for (const name of expandVars(s, env).missing) {
        if (reported.has(name)) continue;
        reported.add(name);
        results.push({
          check: `${name} is not set`,
          ok: false,
          fix: `set ${name} in your shell or in .claude/settings.local.json env`,
        });
      }
    }
  }
  return results;
}
