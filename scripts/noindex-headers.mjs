import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const SOURCES = [
  ['blogPosts.json', 'posts', '/blog/'],
  ['findings.json', 'findings', '/findings/'],
  ['gardenNotes.json', 'notes', '/garden/'],
  ['tilEntries.json', 'entries', '/til/'],
  ['reviews.json', 'reviews', '/reviews/'],
];

export function hiddenPaths(generatedDir) {
  const paths = [];
  for (const [file, key, prefix] of SOURCES) {
    const full = path.join(generatedDir, file);
    if (!existsSync(full)) continue;
    const items = JSON.parse(readFileSync(full, 'utf8'))[key] || [];
    for (const item of items) {
      if (item.slug && item.visibility && item.visibility !== 'public') paths.push(prefix + item.slug);
    }
  }
  return paths;
}

export function noindexHeadersPlugin(generatedDir) {
  return {
    name: 'noindex-headers',
    apply: 'build',
    generateBundle() {
      const paths = hiddenPaths(generatedDir);
      if (paths.length === 0) return;
      const source = paths.map((p) => p + '\n  X-Robots-Tag: noindex, nofollow\n').join('');
      this.emitFile({ type: 'asset', fileName: '_headers', source });
    },
  };
}
