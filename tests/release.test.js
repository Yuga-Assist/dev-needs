import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers/repo.js';

const read = (f) => readFileSync(join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
const version = JSON.parse(read('package.json')).version;

test('package-lock.json has the same version as package.json', () => {
  assert.equal(JSON.parse(read('package-lock.json')).version, version);
});

test('CHANGELOG has a heading for the current version, and Unreleased is empty or absent', () => {
  const md = read('CHANGELOG.md');
  assert.match(md, new RegExp(`^## ${version.replace(/\./g, '\\.')}\\b`, 'm'), `CHANGELOG.md needs "## ${version}"`);
  const unreleased = /^## Unreleased\n([\s\S]*?)(?=^## )/m.exec(md);
  if (unreleased) assert.equal(unreleased[1].trim(), '', 'move Unreleased entries under the version heading when releasing');
});

test('README badge and pinned example use the current version', () => {
  const md = read('README.md');
  assert.ok(md.includes(`badge/version-${version}-`), 'version badge');
  assert.ok(md.includes(`dev-needs#v${version} list`), 'pinned-release example');
});

test('repository has CODEOWNERS and SECURITY.md', () => {
  assert.ok(existsSync(join(ROOT, '.github', 'CODEOWNERS')), '.github/CODEOWNERS');
  assert.ok(existsSync(join(ROOT, 'SECURITY.md')), 'SECURITY.md');
  assert.match(read('.github/CODEOWNERS'), /^\*\s+@\S+/m, 'CODEOWNERS needs a default owner');
});
