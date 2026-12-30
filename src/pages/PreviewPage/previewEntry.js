import { marked } from 'marked';
import { readTimeText } from '../../data/readTime';

export const PREVIEW_PREFIX = 'ns-preview:';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function previewKey(section, slug) {
  return slug ? section + '/' + slug : 'new';
}

export function previewWindowName(key) {
  return 'ns-preview-' + key.replace(/[^a-z0-9-]/gi, '-');
}

function displayDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || '';
  const [year, month, day] = iso.split('-').map(Number);
  return MONTHS[month - 1] + ' ' + day + ', ' + year;
}

function bodyHtml(payload) {
  return payload.format === 'html' ? payload.body : marked.parse(payload.body || '');
}

function common(payload) {
  return {
    slug: payload.slug || 'preview',
    title: payload.title || 'Untitled post',
    excerpt: payload.excerpt || '',
    tags: String(payload.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean),
    visibility: 'public',
  };
}

const BUILDERS = {
  blog: (p, base) => ({ ...base, date: displayDate(p.date), isoDate: p.date, author: 'Numan Syed', readTime: readTimeText(p.body, p.format), contentHtml: bodyHtml(p) }),
  findings: (p, base) => ({
    ...base,
    date: p.date,
    niche: p.niche || 'General',
    readTime: readTimeText(p.body, p.format),
    sources: Array.isArray(p.sources) ? p.sources : [],
    html: bodyHtml(p),
    image: p.image || '',
    imageDark: p.imageDark || '',
    imageAlt: p.imageAlt || '',
  }),
  garden: (p, base) => ({ ...base, status: p.stage || 'seedling', created: displayDate(p.date), lastUpdated: displayDate(p.date), readTime: readTimeText(p.body, p.format), content: bodyHtml(p), connections: Array.isArray(p.connections) ? p.connections : [] }),
  reviews: (p, base) => ({ ...base, id: base.slug, category: p.category || '', rating: Number(p.rating) || 0, date: displayDate(p.date), isoDate: p.date, readTime: readTimeText(p.body, p.format), contentHtml: bodyHtml(p) }),
  til: (p, base) => ({ ...base, id: base.slug, date: displayDate(p.date), content: p.body || '' }),
};

export function buildPreviewEntry(payload) {
  if (!payload || !BUILDERS[payload.section]) return null;
  return { section: payload.section, entry: BUILDERS[payload.section](payload, common(payload)) };
}

export function readPreview(key) {
  try {
    return JSON.parse(window.localStorage.getItem(PREVIEW_PREFIX + key) || 'null');
  } catch {
    return null;
  }
}

export function writePreview(key, payload) {
  window.localStorage.setItem(PREVIEW_PREFIX + key, JSON.stringify({ ...payload, updatedAt: Date.now() }));
}

export function clearPreview(key) {
  try {
    window.localStorage.removeItem(PREVIEW_PREFIX + key);
  } catch {
    // Storage can be unavailable in private windows; there is then nothing to clear.
  }
}
