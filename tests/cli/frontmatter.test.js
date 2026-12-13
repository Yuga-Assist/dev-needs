import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontmatter } from '../../cli/lib/frontmatter.js';

test('folds indented continuation lines of a plain scalar', () => {
  const { data } = parseFrontmatter('---\nname: x\ndescription: first part\n  second part\n  third part\nother: y\n---\nbody');
  assert.equal(data.description, 'first part second part third part');
  assert.equal(data.other, 'y');
});

test('handles CRLF and BOM', () => {
  const { data } = parseFrontmatter('\uFEFF---\r\nname: a\r\ndescription: b\r\n  c\r\n---\r\nbody');
  assert.equal(data.name, 'a');
  assert.equal(data.description, 'b c');
});
