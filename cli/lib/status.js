// Lines for `dev-needs status`: what the installer copied for this scope, and
// which dev-needs plugins are enabled in Claude Code for the same place.

export function statusReport({ scope, copied, enabled }) {
  const where = scope === 'global' ? 'user' : 'project';
  const lines = [];
  const names = Object.keys(copied);
  if (names.length === 0) {
    lines.push(`Copied by the installer (${scope}): none`);
  } else {
    lines.push(`Copied by the installer (${scope}):`);
    for (const n of names) {
      const e = copied[n];
      lines.push(`  ${n}@${e.version}  editors: ${(e.editors ?? []).join(', ')}  skills: ${(e.paths ?? []).length}`);
    }
  }
  const on = [...enabled];
  lines.push(`Enabled as Claude Code plugins (${where}): ${on.length ? on.join(', ') : 'none'}`);
  const dupes = names.filter((n) => enabled.has(n) && (copied[n].editors ?? []).includes('claude-code'));
  for (const n of dupes) {
    lines.push(`  ${n}: duplicate, copied for claude-code and also enabled as a plugin (its skills appear twice); run: dev-needs remove ${n}${scope === 'global' ? ' --scope global' : ''}`);
  }
  return lines;
}
