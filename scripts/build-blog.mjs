import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { keepEntry, readVisibility } from './visibility.mjs';
import { marked } from 'marked';
import { readTimeText } from '../src/data/readTime.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'blog');
const OUTPUT_DIR = path.join(ROOT, 'src', 'generated');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'blogPosts.json');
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
    return `${year}-${month}-${day}`;
  }

  const date = String(value ?? '').trim();
  if (!DATE_RE.test(date)) {
    throw new Error(`${relative(filePath)}: "date" must be YYYY-MM-DD`);
  }
  return date;
}

function formatDisplayDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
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
    throw new Error(`${relative(filePath)}: "tags" must be an array of strings`);
  }
  return value.map((tag) => asString(tag)).filter(Boolean);
}

function renderBody(body, format) {
  if (format === 'html') {
    return body;
  }
  return marked.parse(body.trim());
}

function relative(filePath) {
  return path.relative(ROOT, filePath);
}

function isDraft(filePath) {
  const { data } = matter(readFileSync(filePath, 'utf8'));
  return data.draft === true || String(data.draft ?? '').trim().toLowerCase() === 'true';
}

function parsePost(filePath) {
  const raw = readFileSync(filePath, 'utf8');
  const { data, content } = matter(raw);

  const title = asString(data.title);
  const slug = asString(data.slug) || slugFromFilename(filePath);

  if (!title) {
    throw new Error(`${relative(filePath)}: missing required field "title"`);
  }
  if (data.date == null || data.date === '') {
    throw new Error(`${relative(filePath)}: missing required field "date"`);
  }
  if (!slug) {
    throw new Error(`${relative(filePath)}: missing required field "slug"`);
  }

  const isoDate = normalizeDate(data.date, filePath);

  return {
    slug,
    title,
    date: asString(data.display_date) || formatDisplayDate(isoDate),
    isoDate,
    author: asString(data.author) || 'Numan Syed',
    readTime: readTimeText(content, asString(data.format)),
    excerpt: asString(data.excerpt),
    tags: normalizeTags(data.tags, filePath),
    content: asString(data.search_text),
    contentHtml: renderBody(content, asString(data.format)),
    sourcePath: relative(filePath),
    visibility: readVisibility(data, relative(filePath)),
  };
}

export function buildBlog() {
  const files = walkMarkdownFiles(CONTENT_DIR).sort();
  const posts = files.filter((filePath) => !isDraft(filePath)).map(parsePost).filter(keepEntry);

  const seen = new Map();
  for (const post of posts) {
    if (seen.has(post.slug)) {
      throw new Error(
        `Duplicate blog slug "${post.slug}" in ${seen.get(post.slug)} and ${post.sourcePath}`,
      );
    }
    seen.set(post.slug, post.sourcePath);
  }

  posts.sort((a, b) => {
    if (a.isoDate === b.isoDate) return a.slug.localeCompare(b.slug);
    return a.isoDate < b.isoDate ? 1 : -1;
  });

  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(
    OUTPUT_FILE,
    `${JSON.stringify({ posts }, null, 2)}\n`,
    'utf8',
  );

  return posts;
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const posts = buildBlog();
    console.log(`Wrote ${posts.length} blog post${posts.length === 1 ? '' : 's'} to ${relative(OUTPUT_FILE)}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
