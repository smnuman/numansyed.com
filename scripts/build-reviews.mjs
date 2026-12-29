import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { keepEntry, readVisibility } from './visibility.mjs';
import { marked } from 'marked';
import { readTimeText } from '../src/data/readTime.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'reviews');
const OUTPUT_DIR = path.join(ROOT, 'src', 'generated');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'reviews.json');
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

marked.setOptions({
  gfm: true,
  breaks: false,
});

function walkMarkdownFiles(dir) {
  if (!existsSync(dir)) {
    return [];
  }

  const files = [];
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('.')) {
      continue;
    }
    const fullPath = path.join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...walkMarkdownFiles(fullPath));
    } else if (entry.endsWith('.md')) {
      files.push(fullPath);
    }
  }
  return files;
}

function slugFromFilename(filePath) {
  const base = path.basename(filePath, '.md');
  const dated = base.match(/^\d{4}-\d{2}-\d{2}-(.+)$/);
  return dated ? dated[1] : base;
}

function normalizeDate(value, filePath) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getUTCFullYear();
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  }

  const date = String(value ?? '').trim();
  if (!DATE_RE.test(date)) {
    throw new Error(relative(filePath) + ': "date" must be YYYY-MM-DD');
  }
  return date;
}

function formatDisplayDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return MONTHS[month - 1] + ' ' + day + ', ' + year;
}

function asString(value) {
  if (value == null) return '';
  return String(value).trim();
}

function normalizeRating(value, filePath) {
  const rating = Number(value);
  if (value == null || value === '' || !Number.isFinite(rating) || rating < 0 || rating > 5) {
    throw new Error(relative(filePath) + ': "rating" must be a number from 0 to 5');
  }
  return rating;
}

function relative(filePath) {
  return path.relative(ROOT, filePath);
}

function isDraft(data) {
  return data.draft === true || String(data.draft ?? '').trim().toLowerCase() === 'true';
}

function readEntry(filePath) {
  const { data, content } = matter(readFileSync(filePath, 'utf8'));
  return { data, content, filePath };
}

function renderBody(content, format) {
  if (format === 'html') {
    return content;
  }
  return marked.parse(content.trim());
}

function parseReview({ data, content, filePath }) {
  const title = asString(data.title);
  const slug = asString(data.slug) || slugFromFilename(filePath);

  if (!title) {
    throw new Error(relative(filePath) + ': missing required field "title"');
  }
  if (data.date == null || data.date === '') {
    throw new Error(relative(filePath) + ': missing required field "date"');
  }
  if (!slug) {
    throw new Error(relative(filePath) + ': missing required field "slug"');
  }

  const isoDate = normalizeDate(data.date, filePath);

  return {
    visibility: readVisibility(data, relative(filePath)),
    id: slug,
    slug,
    title,
    category: asString(data.category),
    rating: normalizeRating(data.rating, filePath),
    date: asString(data.display_date) || formatDisplayDate(isoDate),
    isoDate,
    excerpt: asString(data.excerpt),
    readTime: readTimeText(content, asString(data.format)),
    contentHtml: renderBody(content, asString(data.format)),
  };
}

function compareEntries(a, b) {
  const orderA = Number(a.data.order);
  const orderB = Number(b.data.order);
  const hasA = Number.isFinite(orderA);
  const hasB = Number.isFinite(orderB);
  if (hasA && hasB && orderA !== orderB) return orderA - orderB;
  if (hasA !== hasB) return hasA ? -1 : 1;
  return path.basename(b.filePath).localeCompare(path.basename(a.filePath));
}

export function buildReviews() {
  const entries = walkMarkdownFiles(CONTENT_DIR)
    .sort()
    .map(readEntry)
    .filter(({ data }) => !isDraft(data));

  const seen = new Map();
  for (const entry of entries) {
    const slug = asString(entry.data.slug) || slugFromFilename(entry.filePath);
    if (seen.has(slug)) {
      throw new Error(
        'Duplicate review slug "' + slug + '" in ' + seen.get(slug) + ' and ' + relative(entry.filePath),
      );
    }
    seen.set(slug, relative(entry.filePath));
  }

  const reviews = entries.sort(compareEntries).map(parseReview).filter(keepEntry);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(
    OUTPUT_FILE,
    JSON.stringify({ reviews }, null, 2) + '\n',
    'utf8',
  );

  return reviews;
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const reviews = buildReviews();
    console.log('Wrote ' + reviews.length + ' review' + (reviews.length === 1 ? '' : 's') + ' to ' + relative(OUTPUT_FILE));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
