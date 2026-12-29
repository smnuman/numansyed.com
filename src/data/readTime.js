const WORDS_PER_MINUTE = 200;

export const READ_TIME_SECTIONS = ['blog', 'findings', 'garden', 'reviews'];

export function readableText(body, format = 'markdown') {
  let text = String(body || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(figure|svg|script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  if (format !== 'html') {
    text = text
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  }
  return text.replace(/&[a-z0-9#]+;/gi, ' ');
}

export function countWords(body, format) {
  return (readableText(body, format).match(/[\p{L}\p{N}][\p{L}\p{N}'\u2019-]*/gu) || []).length;
}

export function readTimeText(body, format) {
  return Math.max(1, Math.ceil(countWords(body, format) / WORDS_PER_MINUTE)) + ' min read';
}
