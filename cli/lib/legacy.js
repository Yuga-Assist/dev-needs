const START = '<!-- ms-skills -->';
const END = '<!-- /ms-skills -->';

// Returns [{start, end}] ranges (end exclusive) for each block, widened by one adjacent newline.
function findBlocks(text) {
  const ranges = [];
  let from = 0;
  for (;;) {
    const e = text.indexOf(END, from);
    if (e === -1) break;
    const s = text.lastIndexOf(START, e);
    if (s === -1 || s < from) {
      from = e + END.length; // orphan closing marker: leave alone
      continue;
    }
    let start = s;
    let end = e + END.length;
    if (text.startsWith('\r\n', start - 2) && start >= 2) start -= 2;
    else if (start >= 1 && text[start - 1] === '\n') start -= 1;
    else if (text.startsWith('\r\n', end)) end += 2;
    else if (text[end] === '\n') end += 1;
    ranges.push({ start, end, block: text.slice(s, e + END.length) });
    from = e + END.length;
  }
  return ranges;
}

export function findLegacyBlocks(text) {
  return findBlocks(text).map((r) => r.block);
}

export function removeLegacyBlock(text) {
  const ranges = findBlocks(text);
  if (ranges.length === 0) return { text, removed: false };
  let out = '';
  let pos = 0;
  for (const r of ranges) {
    out += text.slice(pos, r.start);
    pos = Math.max(pos, r.end);
  }
  out += text.slice(pos);
  return { text: out, removed: true };
}
