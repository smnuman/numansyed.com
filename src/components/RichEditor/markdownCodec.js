const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})/;

function decodeEntities(text) {
  return text.replace(/&(amp|lt|gt);/g, (match, name) => {
    if (name === 'amp') return '&';
    if (name === 'lt') return '<';
    return '>';
  });
}

function decodeInline(line) {
  let out = '';
  let index = 0;
  while (index < line.length) {
    const tick = line.indexOf('`', index);
    if (tick === -1) {
      out += decodeEntities(line.slice(index));
      break;
    }
    let run = tick;
    while (line[run] === '`') run += 1;
    const fence = line.slice(tick, run);
    const close = line.indexOf(fence, run);
    out += decodeEntities(line.slice(index, tick));
    if (close === -1) {
      out += line.slice(tick);
      break;
    }
    out += line.slice(tick, close + fence.length);
    index = close + fence.length;
  }
  return out;
}

function mapOutsideFences(markdown, mapLine, blankFences) {
  let fence = '';
  return markdown
    .split('\n')
    .map((line) => {
      const match = line.match(FENCE_RE);
      if (fence) {
        if (match && match[1][0] === fence[0] && match[1].length >= fence.length) fence = '';
        return blankFences ? '' : line;
      }
      if (match) {
        fence = match[1];
        return blankFences ? '' : line;
      }
      return mapLine(line);
    })
    .join('\n');
}

export function decodeMarkdownEntities(markdown) {
  return mapOutsideFences(markdown, decodeInline);
}

function stripCode(markdown) {
  return mapOutsideFences(markdown, (line) => line.replace(/(`+)(.*?)\1/g, ''), true);
}

const HTML_TAG_RE = /<\/?[a-zA-Z][a-zA-Z0-9-]*(\s[^<>]*)?\/?>|<!--/;
const TABLE_RE = /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{0,}:?\s*$/m;
const TASK_RE = /^\s*(?:[-*+]|\d+[.)])\s+\[[ xX]\]\s/m;

export function hasUnsupportedRichSyntax(markdown) {
  const text = stripCode(markdown || '');
  return HTML_TAG_RE.test(text) || TABLE_RE.test(text) || TASK_RE.test(text);
}

export function richModeNote(format, body) {
  if (format === 'html') return 'This post is stored as HTML, so it opens in Markdown (source) mode to keep the HTML unchanged.';
  if (hasUnsupportedRichSyntax(body)) return 'This post uses raw HTML, a table, or a task list, so it opens in Markdown mode to keep them unchanged.';
  return '';
}

export function defaultEditorMode(format, body) {
  return richModeNote(format, body) ? 'markdown' : 'rich';
}

export function normalizeMarkdown(markdown) {
  return (markdown || '').replace(/\r\n/g, '\n').trim();
}
