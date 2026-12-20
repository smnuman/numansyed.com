const LINE_PREFIXES = {
  h2: '## ',
  h3: '### ',
  bullet: '- ',
  quote: '> ',
};

function lineBounds(value, start, end) {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  let lineEnd = value.indexOf('\n', end);
  if (lineEnd === -1) lineEnd = value.length;
  if (end > start && value[end - 1] === '\n' && lineEnd > lineStart) {
    lineEnd = value.lastIndexOf('\n', end - 1);
  }
  return { lineStart, lineEnd };
}

function wrap(value, start, end, before, after, placeholder) {
  const selected = value.slice(start, end) || placeholder;
  const next = value.slice(0, start) + before + selected + after + value.slice(end);
  return { value: next, start: start + before.length, end: start + before.length + selected.length };
}

function prefixLines(value, start, end, prefixFor) {
  const { lineStart, lineEnd } = lineBounds(value, start, end);
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const updated = lines.map((line, index) => prefixFor(index) + line).join('\n');
  const next = value.slice(0, lineStart) + updated + value.slice(lineEnd);
  const firstPrefix = prefixFor(0).length;
  if (start === end) {
    const caret = start + firstPrefix;
    return { value: next, start: caret, end: caret };
  }
  return { value: next, start: lineStart, end: lineStart + updated.length };
}

function insertBlock(value, start, end, text, selectFrom, selectTo) {
  const next = value.slice(0, start) + text + value.slice(end);
  return { value: next, start: start + selectFrom, end: start + selectTo };
}

function linkLike(value, start, end, image) {
  const selected = value.slice(start, end);
  const label = selected || (image ? 'alt' : 'text');
  const bang = image ? '!' : '';
  const text = bang + '[' + label + '](url)';
  const urlStart = bang.length + 1 + label.length + 2;
  if (selected) {
    return insertBlock(value, start, end, text, urlStart, urlStart + 3);
  }
  return insertBlock(value, start, end, text, bang.length + 1, bang.length + 1 + label.length);
}

export function applyMarkdownFormat(action, value, selectionStart, selectionEnd) {
  const start = Math.max(0, Math.min(selectionStart, selectionEnd, value.length));
  const end = Math.max(start, Math.min(Math.max(selectionStart, selectionEnd), value.length));
  switch (action) {
    case 'bold':
      return wrap(value, start, end, '**', '**', 'bold text');
    case 'italic':
      return wrap(value, start, end, '*', '*', 'italic text');
    case 'code':
      return wrap(value, start, end, '\u0060', '\u0060', 'code');
    case 'h2':
    case 'h3':
    case 'bullet':
    case 'quote':
      return prefixLines(value, start, end, () => LINE_PREFIXES[action]);
    case 'numbered':
      return prefixLines(value, start, end, (index) => (index + 1) + '. ');
    case 'link':
      return linkLike(value, start, end, false);
    case 'image':
      return linkLike(value, start, end, true);
    case 'codeblock': {
      const selected = value.slice(start, end) || 'code';
      const lead = start > 0 && value[start - 1] !== '\n' ? '\n' : '';
      const trail = end < value.length && value[end] !== '\n' ? '\n' : '';
      const text = lead + '\u0060\u0060\u0060\n' + selected + '\n\u0060\u0060\u0060' + trail;
      const inner = lead.length + 4;
      return insertBlock(value, start, end, text, inner, inner + selected.length);
    }
    case 'divider': {
      const lead = start === 0 || value.slice(0, start).endsWith('\n\n') ? '' : (value[start - 1] === '\n' ? '\n' : '\n\n');
      const trail = end >= value.length || value[end] === '\n' ? '' : '\n';
      const text = lead + '---\n' + trail;
      return insertBlock(value, start, end, text, text.length, text.length);
    }
    default:
      return { value, start, end };
  }
}

export function shortcutAction(event) {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return '';
  const key = String(event.key || '').toLowerCase();
  if (key === 'b') return 'bold';
  if (key === 'i') return 'italic';
  if (key === 'k') return 'link';
  return '';
}
