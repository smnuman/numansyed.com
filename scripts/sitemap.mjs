import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const SITE_ORIGIN = 'https://numansyed.com';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

const SECTIONS = [
  { file: 'blogPosts.json', key: 'posts', prefix: '/blog', date: (item) => item.isoDate || item.date },
  { file: 'findings.json', key: 'findings', prefix: '/findings', date: (item) => item.date },
  { file: 'gardenNotes.json', key: 'notes', prefix: '/garden', date: (item) => item.lastUpdated || item.created },
  { file: 'tilEntries.json', key: 'entries', prefix: '/til', date: (item) => item.date },
  { file: 'reviews.json', key: 'reviews', prefix: '/reviews', date: (item) => item.isoDate || item.date },
];

// Accepts "2026-12-25" or "December 19, 2026" and returns "2026-12-19", or '' when the value is not a date.
export function isoDay(value) {
  const text = String(value ?? '').trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  const long = text.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (!long) return '';
  const month = MONTHS.indexOf(long[1].toLowerCase());
  if (month < 0) return '';
  return long[3] + '-' + String(month + 1).padStart(2, '0') + '-' + long[2].padStart(2, '0');
}

const isPublic = (item) => !item.visibility || item.visibility === 'public';
const newest = (days) => days.filter(Boolean).sort().at(-1) || '';

function readItems(generatedDir, { file, key }) {
  const full = path.join(generatedDir, file);
  if (!existsSync(full)) return [];
  return JSON.parse(readFileSync(full, 'utf8'))[key] || [];
}

export function sitemapEntries(generatedDir) {
  const sections = [];
  const posts = [];
  for (const section of SECTIONS) {
    const items = readItems(generatedDir, section).filter((item) => item.slug && isPublic(item));
    const entries = items.map((item) => ({ loc: section.prefix + '/' + item.slug, lastmod: isoDay(section.date(item)) }));
    sections.push({ loc: section.prefix, lastmod: newest(entries.map((e) => e.lastmod)) });
    posts.push(...entries);
  }
  const home = { loc: '/', lastmod: newest(sections.map((s) => s.lastmod)) };
  return [home, ...sections, { loc: '/about', lastmod: '' }, ...posts];
}

const escapeXml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(entries, origin = SITE_ORIGIN) {
  const urls = entries.map(({ loc, lastmod }) => '  <url>\n    <loc>' + escapeXml(origin + loc) + '</loc>\n' + (lastmod ? '    <lastmod>' + lastmod + '</lastmod>\n' : '') + '  </url>\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('') + '</urlset>\n';
}

export function sitemapPlugin(generatedDir) {
  return {
    name: 'sitemap',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(sitemapEntries(generatedDir)) });
    },
  };
}
