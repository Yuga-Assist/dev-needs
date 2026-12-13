// Minimal YAML frontmatter parser: `key: value` lines plus folded (>) and literal (|) block scalars.
export function parseFrontmatter(text) {
  const src = String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = src.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!m) return { data: {}, body: text };
  const body = src.slice(m[0].length);
  const data = {};
  const lines = m[1].split('\n');
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z0-9_-]+):[ \t]*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    const block = raw.match(/^([>|])[+-]?$/);
    if (block) {
      const parts = [];
      while (i + 1 < lines.length && (/^[ \t]+/.test(lines[i + 1]) || lines[i + 1] === '')) {
        parts.push(lines[++i].trim());
      }
      while (parts.length && parts[parts.length - 1] === '') parts.pop();
      data[key] = block[1] === '>' ? parts.join(' ').replace(/ {2,}/g, ' ').trim() : parts.join('\n');
    } else {
      const parts = [raw.trim()];
      while (i + 1 < lines.length && /^[ \t]+\S/.test(lines[i + 1])) parts.push(lines[++i].trim());
      data[key] = unquote(parts.join(' '));
    }
  }
  return { data, body };
}

function unquote(v) {
  if (v.length >= 2 && ((v[0] === '"' && v.at(-1) === '"') || (v[0] === "'" && v.at(-1) === "'"))) {
    return v.slice(1, -1);
  }
  return v;
}
