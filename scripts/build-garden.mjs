import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { keepEntry, readVisibility } from './visibility.mjs';
import { marked } from 'marked';
import { readTimeText } from '../src/data/readTime.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'garden');
const OUTPUT_DIR = path.join(ROOT, 'src', 'generated');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'gardenNotes.json');
const STATUSES = ['seedling', 'budding', 'evergreen'];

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

function asString(value) {
  if (value == null) return '';
  return String(value).trim();
}

function normalizeList(value, field, filePath) {
  if (value == null || value === '') return [];
  if (typeof value === 'string') {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
  if (!Array.isArray(value)) {
    throw new Error(`${relative(filePath)}: "${field}" must be an array of strings`);
  }
  return value.map((item) => asString(item)).filter(Boolean);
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

function parseNote({ data, content, filePath }) {
  const title = asString(data.title);
  const slug = asString(data.slug) || slugFromFilename(filePath);
  const status = asString(data.status) || 'seedling';

  if (!title) {
    throw new Error(`${relative(filePath)}: missing required field "title"`);
  }
  if (!slug) {
    throw new Error(`${relative(filePath)}: missing required field "slug"`);
  }
  if (!STATUSES.includes(status)) {
    throw new Error(`${relative(filePath)}: "status" must be one of ${STATUSES.join(', ')}`);
  }

  const created = asString(data.created);
  return {
    visibility: readVisibility(data, relative(filePath)),
    slug,
    title,
    status,
    lastUpdated: asString(data.last_updated) || created,
    created,
    excerpt: asString(data.excerpt),
    readTime: readTimeText(content, asString(data.format)),
    tags: normalizeList(data.tags, 'tags', filePath),
    content: renderBody(content, asString(data.format)),
    connections: normalizeList(data.connections, 'connections', filePath),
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

export function buildGarden() {
  const entries = walkMarkdownFiles(CONTENT_DIR)
    .sort()
    .map(readEntry)
    .filter(({ data }) => !isDraft(data));

  const seen = new Map();
  for (const entry of entries) {
    const slug = asString(entry.data.slug) || slugFromFilename(entry.filePath);
    if (seen.has(slug)) {
      throw new Error(
        `Duplicate garden slug "${slug}" in ${seen.get(slug)} and ${relative(entry.filePath)}`,
      );
    }
    seen.set(slug, relative(entry.filePath));
  }

  const notes = entries.sort(compareEntries).map(parseNote).filter(keepEntry);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(
    OUTPUT_FILE,
    `${JSON.stringify({ notes }, null, 2)}\n`,
    'utf8',
  );

  return notes;
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const notes = buildGarden();
    console.log(`Wrote ${notes.length} garden note${notes.length === 1 ? '' : 's'} to ${relative(OUTPUT_FILE)}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
