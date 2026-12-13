import { join } from 'node:path';

export const EDITORS = ['claude-code', 'cursor', 'windsurf', 'aider', 'openai'];

function base(scope, ctx) {
  if (scope === 'local') return ctx.cwd;
  if (scope === 'global') return ctx.home;
  throw new Error(`unknown scope: ${scope}`);
}

export function scopeBase(scope, ctx) {
  return base(scope, ctx);
}

export function skillsDirFor(editor, scope, ctx) {
  if (!EDITORS.includes(editor)) throw new Error(`unknown editor: ${editor}`);
  return join(base(scope, ctx), editor === 'claude-code' ? '.claude' : '.agents', 'skills');
}

export function statePath(scope, ctx) {
  return join(base(scope, ctx), '.dev-needs', 'state.json');
}
