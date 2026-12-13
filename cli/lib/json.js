import { readFileSync } from 'node:fs';

export function readJsonFile(p) {
  const text = readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${p}: invalid JSON`);
  }
}
