#!/usr/bin/env node
// Entry point; Task 6 wires the commands.
import { loadCatalog } from '../lib/catalog.js';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
if (process.argv[2] === 'list') {
  for (const p of loadCatalog(root)) console.log(`${p.name}@${p.version}  ${p.description}`);
}
