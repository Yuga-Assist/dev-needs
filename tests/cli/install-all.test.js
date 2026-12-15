import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalog, resolvePluginNames } from '../../cli/lib/catalog.js';
import { ROOT, EXPECTED_PLUGINS } from '../helpers/repo.js';

const catalog = () => loadCatalog(ROOT);

test('"all" expands to every plugin in the catalog, in catalog order', () => {
  const names = resolvePluginNames(['all'], catalog());
  assert.deepEqual([...names].sort(), [...EXPECTED_PLUGINS].sort());
  assert.deepEqual(names, catalog().map((p) => p.name));
});

test('"all" is case-insensitive and wins when mixed with names', () => {
  assert.deepEqual(resolvePluginNames(['dev-core', 'ALL'], catalog()), catalog().map((p) => p.name));
});

test('plain names pass through once, in the order given', () => {
  assert.deepEqual(resolvePluginNames(['web-qa', 'dev-core', 'web-qa'], catalog()), ['web-qa', 'dev-core']);
});

test('unknown names are rejected with the list of valid ones and "all"', () => {
  assert.throws(() => resolvePluginNames(['dev-core', 'nope'], catalog()), /Unknown plugin\(s\): nope\. Valid: .*dev-core.*, all/);
});

test('no names → empty (the CLI then opens the picker)', () => {
  assert.deepEqual(resolvePluginNames([], catalog()), []);
});
