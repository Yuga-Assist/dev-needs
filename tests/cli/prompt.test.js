import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickMany } from '../../cli/lib/prompt.js';
import { EDITORS } from '../../cli/lib/targets.js';

// Stands in for enquirer's MultiSelect, which turns its `choices` strings into
// objects in place while it runs, then resolves with the chosen names.
class MutatingMultiSelect {
  constructor(opts) { this.opts = opts; }
  async run() {
    const c = this.opts.choices;
    for (let i = 0; i < c.length; i++) c[i] = { name: c[i], value: c[i], enabled: false };
    return [c[0].name];
  }
}

test('pickMany never changes the list it is given (regression: editors became [object Object])', async () => {
  const before = [...EDITORS];
  const picked = await pickMany('Select editors', EDITORS, { Prompt: MutatingMultiSelect });
  assert.deepEqual(picked, ['claude-code']);
  assert.deepEqual(EDITORS, before);
  assert.ok(EDITORS.every((e) => typeof e === 'string'));
});

test('pickMany returns names even if the prompt returns choice objects', async () => {
  class ObjectResult { constructor(o) { this.o = o; } async run() { return [{ name: 'cursor' }, 'windsurf']; } }
  assert.deepEqual(await pickMany('x', ['cursor', 'windsurf'], { Prompt: ObjectResult }), ['cursor', 'windsurf']);
});
