import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { keepEntry, readVisibility } from './visibility.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'til');
const OUTPUT_DIR = path.join(ROOT, 'src', 'generated');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'tilEntries.json');
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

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

function normalizeTags(value, filePath) {
  if (value == null || value === '') return [];
  if (typeof value === 'string') {
    return value.split(',').map((tag) => tag.trim()).filter(Boolean);
  }
  if (!Array.isArray(value)) {
    throw new Error(relative(filePath) + ': "tags" must be an array of strings');
  }
  return value.map((tag) => asString(tag)).filter(Boolean);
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

function parseEntry({ data, content, filePath }, index) {
  const title = asString(data.title);
  const slug = asString(data.slug) || slugFromFilename(filePath);

  if (!title) {
    throw new Error(relative(filePath) + ': missing required field "title"');
  }
  if (data.date == null || data.date === '') {
    throw new Error(relative(filePath) + ': missing required field "date"');
  }

  const isoDate = normalizeDate(data.date, filePath);

  return {
    visibility: readVisibility(data, relative(filePath)),
    id: asString(data.id) || slug || 'til-' + String(index + 1).padStart(3, '0'),
    slug,
    date: asString(data.display_date) || formatDisplayDate(isoDate),
    title,
    content: content.trim(),
    tags: normalizeTags(data.tags, filePath),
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

export function buildTil() {
  const entries = walkMarkdownFiles(CONTENT_DIR)
    .sort()
    .map(readEntry)
    .filter(({ data }) => !isDraft(data));

  const seen = new Map();
  for (const entry of entries) {
    const slug = asString(entry.data.slug) || slugFromFilename(entry.filePath);
    if (seen.has(slug)) {
      throw new Error(
        'Duplicate TIL slug "' + slug + '" in ' + seen.get(slug) + ' and ' + relative(entry.filePath),
      );
    }
    seen.set(slug, relative(entry.filePath));
  }

  const tilEntries = entries.sort(compareEntries).map(parseEntry).filter(keepEntry);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(
    OUTPUT_FILE,
    JSON.stringify({ entries: tilEntries }, null, 2) + '\n',
    'utf8',
  );

  return tilEntries;
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const entries = buildTil();
    console.log('Wrote ' + entries.length + ' TIL ' + (entries.length === 1 ? 'entry' : 'entries') + ' to ' + relative(OUTPUT_FILE));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
