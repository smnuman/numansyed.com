import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { keepEntry, readVisibility } from './visibility.mjs';
import { marked } from 'marked';
import { readTimeText } from '../src/data/readTime.js';
import { parseSourceDate, zoneName } from '../src/data/sourceDate.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'findings');
const OUTPUT_DIR = path.join(ROOT, 'src', 'generated');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'findings.json');
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SOURCE_FIELDS = ['newsletter', 'sender', 'subject', 'gmail_message_id', 'gmail_thread_id', 'url'];
const SOURCE_TYPES = ['newsletter', 'course', 'subscription'];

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

// Record each source's date from the email's Date header, keeping its offset, for example
// date: "2026-12-25T17:45:00-05:00" or the header itself, date: "Thu, 25 Dec 2026 17:45:00 -0500 (EST)".
// Add zone: EST only when the header names the zone. Plain YYYY-MM-DD dates still work.
// See src/data/sourceDate.js for how the date, time and zone label are shown.
function sourceDate(value, filePath, index) {
  if (value == null || value === '') return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const iso = value.toISOString();
    if (iso.endsWith('T00:00:00.000Z')) return parseSourceDate(iso.slice(0, 10));
    console.warn(`warning: ${relative(filePath)}: sources[${index}].date is an unquoted timestamp, read as UTC; quote it to keep its offset`);
    return parseSourceDate(iso.replace(/\.\d+Z$/, 'Z'));
  }
  const parsed = parseSourceDate(asString(value));
  if (parsed) return parsed;
  console.warn(`warning: ${relative(filePath)}: sources[${index}].date "${asString(value)}" is not a date or Date header, leaving it out`);
  return null;
}

function sourceType(value, filePath, index) {
  const type = asString(value).toLowerCase();
  if (!type) return '';
  if (SOURCE_TYPES.includes(type)) return type;
  console.warn(`warning: ${relative(filePath)}: sources[${index}].type "${type}" is unknown, leaving it out`);
  return '';
}

function normalizeSources(value, filePath) {
  if (value == null || value === '') return [];
  if (!Array.isArray(value)) {
    throw new Error(`${relative(filePath)}: "sources" must be an array of objects`);
  }

  return value.map((source, index) => {
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      throw new Error(`${relative(filePath)}: sources[${index}] must be an object`);
    }

    const normalized = {};
    for (const field of SOURCE_FIELDS) {
      const fieldValue = asString(source[field]);
      if (fieldValue) {
        normalized[field] = fieldValue;
      }
    }
    const date = sourceDate(source.date, filePath, index);
    if (date) normalized.date = date.iso;
    const zone = date && date.hour !== null ? zoneName(source.zone) || date.zone : '';
    if (zone) normalized.zone = zone;
    const type = sourceType(source.type, filePath, index);
    if (type) normalized.type = type;
    return normalized;
  });
}

function excerptFromMarkdown(markdown) {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>#-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= 220) return plain;
  return `${plain.slice(0, 217).trimEnd()}…`;
}

function relative(filePath) {
  return path.relative(ROOT, filePath);
}

function isDraft(filePath) {
  const { data } = matter(readFileSync(filePath, 'utf8'));
  return data.draft === true || String(data.draft ?? '').trim().toLowerCase() === 'true';
}

function parseFinding(filePath) {
  const raw = readFileSync(filePath, 'utf8');
  const { data, content } = matter(raw);
  const body = content.trim();

  const title = asString(data.title);
  const niche = asString(data.niche);
  const slug = asString(data.slug) || slugFromFilename(filePath);

  if (!title) {
    throw new Error(`${relative(filePath)}: missing required field "title"`);
  }
  if (data.date == null || data.date === '') {
    throw new Error(`${relative(filePath)}: missing required field "date"`);
  }
  if (!niche) {
    throw new Error(`${relative(filePath)}: missing required field "niche"`);
  }
  if (!slug) {
    throw new Error(`${relative(filePath)}: missing required field "slug"`);
  }

  const date = normalizeDate(data.date, filePath);
  const excerpt = asString(data.excerpt) || excerptFromMarkdown(body);

  return {
    title,
    date,
    slug,
    niche,
    tags: normalizeTags(data.tags, filePath),
    excerpt,
    readTime: readTimeText(body),
    sources: normalizeSources(data.sources, filePath),
    html: marked.parse(body),
    sourcePath: relative(filePath),
    visibility: readVisibility(data, relative(filePath)),
    ...readImage(data, relative(filePath)),
  };
}

function checkImagePath(value, key, file) {
  if (!value.startsWith('/images/')) {
    throw new Error(`${file}: "${key}" must be a path under /images/`);
  }
  if (!/\.(svg|webp)$/.test(value)) {
    throw new Error(`${file}: "${key}" must be an .svg or .webp file`);
  }
}

function readImage(data, file) {
  const image = asString(data.image);
  if (!image) return {};
  checkImagePath(image, 'image', file);
  const imageAlt = asString(data.imageAlt);
  if (!imageAlt) {
    throw new Error(`${file}: "image" needs "imageAlt" text`);
  }
  const imageDark = asString(data.imageDark);
  if (imageDark) {
    checkImagePath(imageDark, 'imageDark', file);
  }
  return imageDark ? { image, imageAlt, imageDark } : { image, imageAlt };
}

export function buildFindings() {
  const files = walkMarkdownFiles(CONTENT_DIR).sort();
  const findings = files.filter((filePath) => !isDraft(filePath)).map(parseFinding).filter(keepEntry);

  const seen = new Map();
  for (const finding of findings) {
    if (seen.has(finding.slug)) {
      throw new Error(
        `Duplicate finding slug "${finding.slug}" in ${seen.get(finding.slug)} and ${finding.sourcePath}`,
      );
    }
    seen.set(finding.slug, finding.sourcePath);
  }

  findings.sort((a, b) => {
    if (a.date === b.date) return a.slug.localeCompare(b.slug);
    return a.date < b.date ? 1 : -1;
  });

  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(
    OUTPUT_FILE,
    `${JSON.stringify({ findings }, null, 2)}\n`,
    'utf8',
  );

  return findings;
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const findings = buildFindings();
    console.log(`Wrote ${findings.length} finding${findings.length === 1 ? '' : 's'} to ${relative(OUTPUT_FILE)}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
