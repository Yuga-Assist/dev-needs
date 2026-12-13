import { test } from 'node:test';
import assert from 'node:assert/strict';
import { removeLegacyBlock } from '../../cli/lib/legacy.js';

const B = '<!-- ms-skills -->\nstuff\n<!-- /ms-skills -->';

test('removes block and one preceding newline', () => {
  const r = removeLegacyBlock(`before\n${B}\nafter\n`);
  assert.deepEqual(r, { text: 'before\nafter\n', removed: true });
});
test('block at start removes following newline', () => {
  assert.equal(removeLegacyBlock(`${B}\nafter`).text, 'after');
});
test('no block unchanged', () => {
  assert.deepEqual(removeLegacyBlock('abc\n'), { text: 'abc\n', removed: false });
});
test('CRLF', () => {
  const t = `a\r\n<!-- ms-skills -->\r\nx\r\n<!-- /ms-skills -->\r\nb\r\n`;
  assert.deepEqual(removeLegacyBlock(t), { text: 'a\r\nb\r\n', removed: true });
});
test('multiple blocks', () => {
  const r = removeLegacyBlock(`a\n${B}\nb\n${B}\nc`);
  assert.deepEqual(r, { text: 'a\nb\nc', removed: true });
});

test('orphan opening marker: only innermost pair removed', () => {
  const t = `keep1\n<!-- ms-skills -->\nUSER NOTES\n${B}\nkeep2\n`;
  assert.deepEqual(removeLegacyBlock(t), { text: 'keep1\n<!-- ms-skills -->\nUSER NOTES\nkeep2\n', removed: true });
});
test('orphan closing marker unchanged', () => {
  const t = 'a\n<!-- /ms-skills -->\nb\n';
  assert.deepEqual(removeLegacyBlock(t), { text: t, removed: false });
});
