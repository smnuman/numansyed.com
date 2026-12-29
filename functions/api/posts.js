import { hasValidSession, postsConfigured } from '../../server/editorAuth.js';

const REPO = 'smnuman/numansyed.com';
const BRANCH = 'main';
const SECTIONS = ['blog', 'findings', 'garden', 'til', 'reviews'];
const SECTION_LABELS = {
  blog: 'blog',
  findings: 'findings',
  garden: 'garden',
  til: 'Today I learned',
  reviews: 'reviews',
};
const GARDEN_STATUSES = ['seedling', 'budding', 'evergreen'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SHA_RE = /^[0-9a-f]{40}$/;
const MAX_BODY_CHARS = 200000;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const COMMON_KEYS = ['title', 'slug', 'draft', 'target_section'];
const VISIBILITIES = ['public', 'unlisted', 'private'];
const MANAGED_KEYS = {
  blog: [...COMMON_KEYS, 'date', 'display_date', 'excerpt', 'tags', 'read_time', 'format'],
  findings: [...COMMON_KEYS, 'date', 'excerpt', 'tags', 'niche'],
  garden: [...COMMON_KEYS, 'status', 'created', 'last_updated', 'excerpt', 'tags', 'format'],
  til: [...COMMON_KEYS, 'date', 'display_date', 'tags', 'format'],
  reviews: [...COMMON_KEYS, 'date', 'display_date', 'excerpt', 'category', 'rating', 'format'],
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToUtf8(base64) {
  const binary = atob(String(base64).replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function authorize(request, env) {
  if (!postsConfigured(env)) {
    throw new HttpError(503, 'Editor API is not configured');
  }
  if (!(await hasValidSession(request, env.SESSION_SECRET))) {
    throw new HttpError(401, 'Sign in with GitHub to use the editor');
  }
}

function githubHeaders(env) {
  return {
    Authorization: 'Bearer ' + env.GITHUB_TOKEN,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'numansyed-com-editor',
  };
}

async function github(env, path, init = {}) {
  return fetch('https://api.github.com/repos/' + REPO + path, {
    ...init,
    headers: { ...githubHeaders(env), ...(init.headers || {}) },
  });
}

function encodePath(path) {
  return path.split('/').map(encodeURIComponent).join('/');
}

function contentDir(section) {
  return 'content/' + section;
}

function draftsDir(section) {
  return contentDir(section) + '/.drafts';
}

function draftEditPath(section, slug) {
  return draftsDir(section) + '/' + slug + '.md';
}

function isDraftEditPath(path) {
  return /^content\/[a-z]+\/\.drafts\/[^/]+\.md$/.test(path);
}

function newFilePath(section, date, slug) {
  const name = date + '-' + slug + '.md';
  if (section === 'findings') return contentDir(section) + '/' + date.slice(0, 4) + '/' + name;
  return contentDir(section) + '/' + name;
}

function pathAllowed(section, path) {
  const prefix = contentDir(section) + '/';
  if (!path.startsWith(prefix) || path.includes('..') || !path.endsWith('.md')) return false;
  const rest = path.slice(prefix.length).split('/');
  if (rest.some((part) => part.startsWith('.') && part !== '.drafts')) return false;
  if (rest.includes('.drafts')) return rest.length === 2 && rest[0] === '.drafts';
  return true;
}

async function listMarkdownFiles(env) {
  const response = await github(env, '/git/trees/' + BRANCH + '?recursive=1');
  if (response.status === 404) return [];
  if (!response.ok) {
    throw new HttpError(502, 'Could not list content files on GitHub');
  }
  const data = await response.json();
  const tree = Array.isArray(data.tree) ? data.tree : [];
  return tree
    .filter((entry) => entry.type === 'blob' && typeof entry.path === 'string')
    .filter((entry) => SECTIONS.some((section) => pathAllowed(section, entry.path)))
    .map((entry) => ({ path: entry.path, sha: entry.sha }));
}

function filesInSection(files, section) {
  const prefix = contentDir(section) + '/';
  return files.filter((file) => file.path.startsWith(prefix) && !isDraftEditPath(file.path));
}

function draftEditsInSection(files, section) {
  const prefix = draftsDir(section) + '/';
  return files.filter((file) => file.path.startsWith(prefix) && isDraftEditPath(file.path));
}

async function readFile(env, path) {
  const response = await github(env, '/contents/' + encodePath(path) + '?ref=' + BRANCH);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new HttpError(502, 'Could not read the file from GitHub');
  }
  const file = await response.json();
  if (Array.isArray(file)) return null;
  return { path: file.path, sha: file.sha, content: base64ToUtf8(file.content || '') };
}

function splitFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { frontmatter: '', body: content };
  return { frontmatter: match[1], body: content.slice(match[0].length) };
}

function unquote(value) {
  const text = value.trim();
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) {
    return text.slice(1, -1).replace(/''/g, "'");
  }
  return text;
}

function slugFromPath(path) {
  const base = path.split('/').pop().replace(/\.md$/, '');
  const dated = base.match(/^\d{4}-\d{2}-\d{2}-(.+)$/);
  return dated ? dated[1] : base;
}

function frontmatterBlocks(frontmatter) {
  const blocks = [];
  for (const line of frontmatter.split(/\r?\n/)) {
    const key = line.match(/^([A-Za-z0-9_-]+)\s*:/);
    if (key || blocks.length === 0) {
      blocks.push({ key: key ? key[1] : '', lines: [line] });
    } else {
      blocks[blocks.length - 1].lines.push(line);
    }
  }
  return blocks;
}

function blockValue(block) {
  return unquote(block.lines[0].replace(/^[A-Za-z0-9_-]+\s*:/, ''));
}

function frontmatterValue(frontmatter, key) {
  const block = frontmatterBlocks(frontmatter).find((entry) => entry.key === key);
  return block ? blockValue(block) : '';
}

function listFromBlock(block) {
  const inline = block.lines[0].replace(/^[A-Za-z0-9_-]+\s*:/, '').trim();
  if (inline.startsWith('[')) {
    return inline.slice(1, -1).split(',').map(unquote).filter(Boolean);
  }
  if (inline) return inline.split(',').map(unquote).filter(Boolean);
  return block.lines.slice(1).map((line) => line.replace(/^\s*-\s*/, '')).map(unquote).filter(Boolean);
}

function frontmatterList(frontmatter, key) {
  const block = frontmatterBlocks(frontmatter).find((entry) => entry.key === key);
  return block ? listFromBlock(block) : [];
}

function frontmatterSlug(content, path) {
  const { frontmatter } = splitFrontmatter(content);
  return frontmatterValue(frontmatter, 'slug') || slugFromPath(path);
}

function isDraftContent(content) {
  const { frontmatter } = splitFrontmatter(content);
  return frontmatterValue(frontmatter, 'draft').toLowerCase() === 'true';
}

function parseSources(frontmatter) {
  const block = frontmatterBlocks(frontmatter).find((entry) => entry.key === 'sources');
  if (!block) return [];
  const sources = [];
  for (const line of block.lines.slice(1)) {
    const item = line.match(/^\s*-\s*(.*)$/);
    if (item) {
      sources.push({});
      if (!item[1].trim()) continue;
    }
    const pair = line.replace(/^\s*-\s*/, '').match(/^\s*([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (pair && sources.length > 0) sources[sources.length - 1][pair[1]] = unquote(pair[2]);
  }
  return sources;
}

function yamlString(value) {
  return '"' + String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ') + '"';
}

function displayDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return MONTHS[month - 1] + ' ' + day + ', ' + year;
}

function isoFromDisplay(value) {
  const text = String(value || '').trim();
  if (DATE_RE.test(text)) return text;
  const match = text.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (!match) return '';
  const month = MONTHS.findIndex((name) => name.toLowerCase() === match[1].toLowerCase()) + 1;
  if (!month) return '';
  return match[3] + '-' + String(month).padStart(2, '0') + '-' + String(Number(match[2])).padStart(2, '0');
}

function dateFromPath(path) {
  const match = path.split('/').pop().match(/^(\d{4}-\d{2}-\d{2})-/);
  return match ? match[1] : '';
}

function readTime(body, format) {
  const text = format === 'html' ? body.replace(/<[^>]+>/g, ' ') : body;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200)) + ' min read';
}

function trimBlankLines(text) {
  return text.replace(/^(?:[ \t]*\n)+/, '').replace(/\s+$/, '');
}

function isValidDate(value) {
  if (!DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function normalizeTags(value) {
  const list = Array.isArray(value) ? value : String(value ?? '').split(',');
  return list.map((tag) => String(tag).trim()).filter(Boolean);
}

function normalizeVisibility(value) {
  const text = String(value ?? '').trim().toLowerCase();
  return VISIBILITIES.includes(text) ? text : '';
}

function optionalSha(value) {
  const sha = value ? String(value) : '';
  if (sha && !SHA_RE.test(sha)) {
    throw new HttpError(400, 'Invalid file version');
  }
  return sha;
}

function normalizeSection(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const section = String(value).trim();
  if (!SECTIONS.includes(section)) {
    throw new HttpError(400, 'Section must be one of ' + SECTIONS.join(', '));
  }
  return section;
}

function tagLines(tags) {
  if (tags.length === 0) return ['tags: []'];
  return ['tags:', ...tags.map((tag) => '  - ' + yamlString(tag))];
}

function sourceLines(existingSources, fields) {
  const sources = existingSources.map((source) => ({ ...source }));
  if (fields.source || fields.sourceUrl) {
    const first = sources[0] || {};
    if (fields.source) first.newsletter = fields.source;
    else delete first.newsletter;
    if (fields.sourceUrl) first.url = fields.sourceUrl;
    else delete first.url;
    sources[0] = first;
  } else if (sources.length > 0) {
    delete sources[0].newsletter;
    delete sources[0].url;
    if (Object.keys(sources[0]).length === 0) sources.shift();
  }
  const kept = sources.filter((source) => Object.keys(source).length > 0);
  if (kept.length === 0) return [];
  const lines = ['sources:'];
  for (const source of kept) {
    const entries = Object.entries(source);
    entries.forEach(([key, value], index) => {
      lines.push((index === 0 ? '  - ' : '    ') + key + ': ' + yamlString(value));
    });
  }
  return lines;
}

function sectionLines(section, existing, fields, blocks) {
  const lines = [];
  const had = (key) => blocks.some((block) => block.key === key);
  const display = displayDate(fields.date);
  if (section === 'garden') {
    lines.push('status: ' + yamlString(fields.stage || 'seedling'));
    lines.push('created: ' + yamlString(display));
    const previous = existing ? frontmatterValue(existing, 'last_updated') : '';
    const createdBefore = existing ? frontmatterValue(existing, 'created') : '';
    const dateChanged = !existing || isoFromDisplay(createdBefore) !== fields.date;
    lines.push('last_updated: ' + yamlString(dateChanged || !previous ? display : previous));
    lines.push('excerpt: ' + yamlString(fields.excerpt));
    lines.push(...tagLines(fields.tags));
    return lines;
  }
  lines.push('date: ' + fields.date);
  if (section !== 'findings' && (!existing || had('display_date'))) {
    lines.push('display_date: ' + yamlString(display));
  }
  if (section === 'blog') {
    if (!existing) lines.push('author: "Numan Syed"');
    const keptReadTime = blocks.find((block) => block.key === 'read_time');
    if (keptReadTime && fields.readTime === blockValue(keptReadTime)) lines.push(...keptReadTime.lines);
    else if (fields.readTime) lines.push('read_time: ' + yamlString(fields.readTime));
    else lines.push('read_time: ' + yamlString(readTime(fields.body, fields.format)));
    lines.push('excerpt: ' + yamlString(fields.excerpt));
    lines.push(...tagLines(fields.tags));
  } else if (section === 'findings') {
    lines.push('niche: ' + yamlString(fields.niche || 'General'));
    lines.push(...tagLines(fields.tags));
    lines.push('excerpt: ' + yamlString(fields.excerpt));
    lines.push(...sourceLines(existing ? parseSources(existing) : [], fields));
  } else if (section === 'til') {
    lines.push(...tagLines(fields.tags));
  } else if (section === 'reviews') {
    lines.push('category: ' + yamlString(fields.category));
    lines.push('rating: ' + String(fields.rating));
    lines.push('excerpt: ' + yamlString(fields.excerpt));
  }
  return lines;
}

function targetFieldLines(section, target, fields, lines) {
  const present = (key) => lines.some((line) => line.startsWith(key + ':'));
  const extra = [];
  if (target === 'reviews') {
    if (!present('category') && fields.category) extra.push('category: ' + yamlString(fields.category));
    if (!present('rating')) extra.push('rating: ' + String(fields.rating));
  }
  if (target === 'garden' && !present('status') && fields.stage) {
    extra.push('status: ' + yamlString(fields.stage));
  }
  if (target === 'findings') {
    if (!present('niche') && fields.niche) extra.push('niche: ' + yamlString(fields.niche));
    if (!present('sources') && (fields.source || fields.sourceUrl)) extra.push(...sourceLines([], fields));
  }
  if (section === 'til' && target !== 'til' && !present('excerpt') && fields.excerpt) {
    extra.push('excerpt: ' + yamlString(fields.excerpt));
  }
  return extra;
}

function buildFrontmatter(section, existing, fields, options) {
  const blocks = existing ? frontmatterBlocks(existing) : [];
  const managed = new Set(MANAGED_KEYS[section]);
  const sourcesManaged = section === 'findings';
  const kept = blocks.filter((block) => block.key !== '' && !managed.has(block.key)
    && !(sourcesManaged && block.key === 'sources')
    && !(fields.visibility && block.key === 'visibility'));
  const lines = [
    'title: ' + yamlString(fields.title),
    'slug: ' + yamlString(fields.slug),
  ];
  const tilId = blocks.find((block) => block.key === 'id');
  if (section === 'til' && tilId) {
    lines.push(...tilId.lines);
  }
  lines.push(...sectionLines(section, existing, fields, blocks));
  if (fields.visibility && fields.visibility !== 'public') lines.push('visibility: ' + fields.visibility);
  for (const block of kept) {
    if (section === 'til' && block.key === 'id') continue;
    lines.push(...block.lines);
  }
  if (fields.format === 'html') lines.push('format: html');
  else if (fields.format === 'text') lines.push('format: text');
  if (options.draft) lines.push('draft: true');
  if (options.targetSection) {
    lines.push('target_section: ' + yamlString(options.targetSection));
    lines.push(...targetFieldLines(section, options.targetSection, fields, lines));
  }
  return '---\n' + lines.join('\n') + '\n---\n';
}

function fileContent(section, frontmatter, fields, options) {
  return buildFrontmatter(section, frontmatter, fields, options) + '\n' + trimBlankLines(fields.body) + '\n';
}

function normalizeFormat(value, fallback) {
  if (value === 'html' || value === 'text' || value === 'markdown') return value;
  return fallback;
}

function validatePayload(payload) {
  const section = normalizeSection(payload.section, 'blog');
  const sourceSection = normalizeSection(payload.sourceSection, section);
  const slug = String(payload.slug ?? '').trim();
  const date = String(payload.date ?? '').trim();
  const title = String(payload.title ?? '').trim();
  const body = typeof payload.body === 'string' ? payload.body : '';
  if (!SLUG_RE.test(slug) || slug.length > 100) {
    throw new HttpError(400, 'Slug must use lowercase letters, numbers, and single hyphens');
  }
  if (!isValidDate(date)) {
    throw new HttpError(400, 'Date must be a real date in YYYY-MM-DD form');
  }
  if (!title || title.length > 200) {
    throw new HttpError(400, 'Title is required (up to 200 characters)');
  }
  if (!body.trim() || body.length > MAX_BODY_CHARS) {
    throw new HttpError(400, 'Body is required');
  }
  const sha = optionalSha(payload.sha);
  const path = payload.path ? String(payload.path) : '';
  if (path && !pathAllowed(sourceSection, path) && !pathAllowed(section, path)) {
    throw new HttpError(400, 'Invalid file path');
  }
  const stage = String(payload.stage ?? payload.status ?? '').trim().toLowerCase();
  if (stage && !GARDEN_STATUSES.includes(stage)) {
    throw new HttpError(400, 'Garden stage must be seedling, budding, or evergreen');
  }
  let rating = payload.rating === undefined || payload.rating === null || payload.rating === '' ? 0 : Number(payload.rating);
  if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
    throw new HttpError(400, 'Rating must be a number from 0 to 5');
  }
  rating = Math.round(rating * 2) / 2;
  const sourceUrl = String(payload.source_url ?? payload.sourceUrl ?? '').trim();
  if (sourceUrl && !/^https?:\/\/[^\s]+$/.test(sourceUrl)) {
    throw new HttpError(400, 'Source URL must start with http:// or https://');
  }
  return {
    section,
    sourceSection,
    slug,
    date,
    title,
    body: body.replace(/\r\n/g, '\n'),
    excerpt: String(payload.excerpt ?? '').trim(),
    tags: normalizeTags(payload.tags),
    format: normalizeFormat(payload.format, ''),
    readTime: String(payload.readTime ?? payload.read_time ?? '').trim(),
    stage,
    niche: String(payload.niche ?? '').trim(),
    category: String(payload.category ?? '').trim(),
    rating,
    source: String(payload.source ?? '').trim(),
    sourceUrl,
    draft: payload.draft === true || payload.draft === 'true',
    visibility: normalizeVisibility(payload.visibility),
    sha,
    path,
    liveSha: optionalSha(payload.liveSha),
    draftSha: optionalSha(payload.draftSha),
  };
}

function describeFile(section, file) {
  const { frontmatter, body } = splitFrontmatter(file.content);
  const gardenDate = isoFromDisplay(frontmatterValue(frontmatter, 'created'));
  const date = isoFromDisplay(frontmatterValue(frontmatter, 'date')) || gardenDate || dateFromPath(file.path);
  const format = frontmatterValue(frontmatter, 'format');
  const sources = section === 'findings' ? parseSources(frontmatter) : [];
  const first = sources[0] || {};
  const ratingText = frontmatterValue(frontmatter, 'rating');
  return {
    title: frontmatterValue(frontmatter, 'title'),
    slug: frontmatterValue(frontmatter, 'slug') || slugFromPath(file.path),
    date,
    display_date: frontmatterValue(frontmatter, 'display_date')
      || (section === 'garden' ? frontmatterValue(frontmatter, 'created') : '')
      || (date ? displayDate(date) : ''),
    excerpt: frontmatterValue(frontmatter, 'excerpt'),
    tags: frontmatterList(frontmatter, 'tags'),
    readTime: frontmatterValue(frontmatter, 'read_time'),
    format: format === 'html' || format === 'text' ? format : 'markdown',
    stage: frontmatterValue(frontmatter, 'status'),
    niche: frontmatterValue(frontmatter, 'niche'),
    category: frontmatterValue(frontmatter, 'category'),
    rating: ratingText === '' ? null : Number(ratingText),
    source: first.newsletter || first.subject || '',
    source_url: first.url || '',
    sources,
    target_section: frontmatterValue(frontmatter, 'target_section'),
    draft: isDraftContent(file.content),
    visibility: normalizeVisibility(frontmatterValue(frontmatter, 'visibility')) || 'public',
    body: trimBlankLines(body),
  };
}

async function findBySlug(env, files, section, slug) {
  const candidates = filesInSection(files, section);
  const direct = candidates.filter((file) => slugFromPath(file.path) === slug);
  const rest = candidates.filter((file) => slugFromPath(file.path) !== slug);
  for (const file of [...direct, ...rest]) {
    const loaded = await readFile(env, file.path);
    if (loaded && frontmatterSlug(loaded.content, loaded.path) === slug) {
      return loaded;
    }
  }
  return null;
}

async function loadState(env, sourceSection, section, slug) {
  const files = await listMarkdownFiles(env);
  const [main, draftEdit] = await Promise.all([
    findBySlug(env, files, sourceSection, slug),
    readFile(env, draftEditPath(sourceSection, slug)),
  ]);
  const mainIsDraft = Boolean(main) && isDraftContent(main.content);
  const state = {
    files,
    main,
    draftEdit,
    mainIsDraft,
    live: main && !mainIsDraft ? main : null,
    targetMain: null,
    targetDraftEdit: null,
  };
  if (section !== sourceSection) {
    [state.targetMain, state.targetDraftEdit] = await Promise.all([
      findBySlug(env, files, section, slug),
      readFile(env, draftEditPath(section, slug)),
    ]);
  }
  return state;
}

function summarizeDraft(section, file, kind) {
  const info = describeFile(section, file);
  const summary = {
    section,
    slug: info.slug,
    title: info.title,
    date: info.date,
    displayDate: info.display_date,
    excerpt: info.excerpt,
    tags: info.tags,
    path: file.path,
    sha: file.sha,
    kind,
    isDraftEdit: kind === 'edit',
  };
  if (kind === 'edit' && info.target_section && info.target_section !== section && SECTIONS.includes(info.target_section)) {
    summary.targetSection = info.target_section;
  }
  return summary;
}

async function listDrafts(env) {
  const files = await listMarkdownFiles(env);
  const drafts = [];
  for (const section of SECTIONS) {
    const [loaded, loadedEdits] = await Promise.all([
      Promise.all(filesInSection(files, section).map((file) => readFile(env, file.path))),
      Promise.all(draftEditsInSection(files, section).map((file) => readFile(env, file.path))),
    ]);
    for (const file of loaded) {
      if (file && isDraftContent(file.content)) drafts.push(summarizeDraft(section, file, 'draft'));
    }
    for (const file of loadedEdits) {
      if (file) drafts.push(summarizeDraft(section, file, 'edit'));
    }
  }
  drafts.sort((a, b) => {
    if (a.date === b.date) return (a.section + a.slug).localeCompare(b.section + b.slug);
    return a.date < b.date ? 1 : -1;
  });
  return json({ drafts });
}

async function handleGet(request, env) {
  const params = new URL(request.url).searchParams;
  if (params.get('drafts') === '1') {
    return listDrafts(env);
  }
  const section = normalizeSection(params.get('section'), 'blog');
  const slug = params.get('slug') || '';
  if (!SLUG_RE.test(slug)) {
    throw new HttpError(400, 'Slug must use lowercase letters, numbers, and single hyphens');
  }
  const state = await loadState(env, section, section, slug);
  const source = state.draftEdit || state.main;
  if (!source) {
    throw new HttpError(404, 'No post found for this slug in ' + SECTION_LABELS[section]);
  }
  const info = describeFile(section, source);
  const target = info.target_section && SECTIONS.includes(info.target_section) ? info.target_section : '';
  return json({
    ...info,
    section,
    target_section: state.draftEdit ? target : '',
    path: source.path,
    sha: source.sha,
    content: source.content,
    draft: state.draftEdit ? true : state.mainIsDraft,
    hasLiveVersion: Boolean(state.live),
    hasLivePost: Boolean(state.live),
    hasDraftEdit: Boolean(state.draftEdit),
    livePath: state.main ? state.main.path : '',
    liveSha: state.main ? state.main.sha : '',
    draftPath: state.draftEdit ? state.draftEdit.path : '',
    draftSha: state.draftEdit ? state.draftEdit.sha : '',
  });
}

async function putFile(env, path, content, message, sha) {
  const payload = { message, content: utf8ToBase64(content), branch: BRANCH };
  if (sha) payload.sha = sha;
  const response = await github(env, '/contents/' + encodePath(path), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (response.status === 409 || response.status === 422) {
    throw new HttpError(409, 'The post changed on GitHub or already exists. Reload and try again.');
  }
  if (!response.ok) {
    throw new HttpError(502, 'GitHub rejected the commit');
  }
  const result = await response.json();
  return { sha: result.content?.sha || '', commitUrl: result.commit?.html_url || '' };
}

async function deleteFile(env, path, sha, message) {
  const response = await github(env, '/contents/' + encodePath(path), {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha, branch: BRANCH }),
  });
  if (response.status === 404) return '';
  if (response.status === 409) {
    throw new HttpError(409, 'The post changed on GitHub. Reload and try again.');
  }
  if (!response.ok) {
    throw new HttpError(502, 'The post was saved, but an old copy could not be removed');
  }
  const result = await response.json();
  return result.commit?.html_url || '';
}

function stateResponse(fields, state, extra, status) {
  return json({ ok: true, slug: fields.slug, ...state, ...extra }, status);
}

function baseFormat(file, fallback) {
  if (!file) return fallback;
  const { frontmatter } = splitFrontmatter(file.content);
  const format = frontmatterValue(frontmatter, 'format');
  return format === 'html' || format === 'text' ? format : 'markdown';
}

function defaultFormat(section) {
  return section === 'til' ? 'text' : 'markdown';
}

function fieldsForWrite(fields, section, base, sameSection) {
  const next = { ...fields };
  if (!next.format) next.format = sameSection ? baseFormat(base, defaultFormat(section)) : defaultFormat(section);
  if (section === 'garden' && !next.stage) {
    const previous = base && sameSection ? frontmatterValue(splitFrontmatter(base.content).frontmatter, 'status') : '';
    next.stage = GARDEN_STATUSES.includes(previous) ? previous : 'seedling';
  }
  if (section === 'blog' && !next.readTime && base && sameSection) {
    next.readTime = frontmatterValue(splitFrontmatter(base.content).frontmatter, 'read_time');
  }
  if (section === 'findings' && !next.niche && base && sameSection) {
    next.niche = frontmatterValue(splitFrontmatter(base.content).frontmatter, 'niche');
  }
  return next;
}

function checkStale(expected, actual, message) {
  if (expected && expected !== actual) {
    throw new HttpError(409, message);
  }
}

async function saveDraftEdit(env, fields, state) {
  const path = draftEditPath(fields.sourceSection, fields.slug);
  const existing = state.draftEdit;
  if (existing) checkStale(fields.draftSha, existing.sha, 'The draft edit changed on GitHub. Reload and try again.');
  checkStale(fields.liveSha, state.live.sha, 'The live post changed on GitHub. Reload and try again.');
  const base = existing || state.live;
  const sameSection = fields.section === fields.sourceSection;
  const writeFields = fieldsForWrite(fields, fields.sourceSection, base, true);
  if (!sameSection && fields.section !== fields.sourceSection) {
    writeFields.format = baseFormat(base, defaultFormat(fields.sourceSection));
  }
  const { frontmatter } = splitFrontmatter(base.content);
  const targetSection = sameSection ? '' : fields.section;
  const content = fileContent(fields.sourceSection, frontmatter, writeFields, { draft: false, targetSection });
  const message = (existing ? 'Update' : 'Save') + ' draft edit (' + SECTION_LABELS[fields.sourceSection] + '): ' + fields.title;
  const written = await putFile(env, path, content, message, existing ? existing.sha : '');
  return stateResponse(fields, {
    section: fields.sourceSection,
    target_section: targetSection,
    path,
    sha: written.sha,
    draft: true,
    hasLiveVersion: true,
    hasLivePost: true,
    hasDraftEdit: true,
    livePath: state.live.path,
    liveSha: state.live.sha,
    draftPath: path,
    draftSha: written.sha,
  }, { commitUrl: written.commitUrl, kind: 'edit' }, existing ? 200 : 201);
}

function ensureTargetFree(fields, state) {
  if (fields.section === fields.sourceSection) return;
  if (state.targetMain) {
    throw new HttpError(409, 'A post with this slug already exists in ' + SECTION_LABELS[fields.section]);
  }
}

async function saveMainFile(env, fields, state) {
  const editing = Boolean(state.main);
  const moving = fields.section !== fields.sourceSection;
  if (editing && !fields.sha && !fields.liveSha) {
    throw new HttpError(409, 'A post with this slug already exists');
  }
  if (editing) {
    checkStale(fields.liveSha || fields.sha, state.main.sha, 'The post changed on GitHub. Reload and try again.');
    if (fields.sha && fields.path && fields.path !== state.main.path
      && fields.path !== draftEditPath(fields.sourceSection, fields.slug)) {
      throw new HttpError(409, 'The post file does not match this slug');
    }
  }
  if (!editing && !moving) {
    const newPath = newFilePath(fields.section, fields.date, fields.slug);
    if (await readFile(env, newPath)) {
      throw new HttpError(409, 'A post with this slug already exists');
    }
  }
  if (moving && !editing) ensureTargetFree(fields, state);
  if (moving && editing) ensureTargetFree(fields, state);

  const path = moving || !editing
    ? newFilePath(fields.section, fields.date, fields.slug)
    : state.main.path;
  if ((moving || !editing) && path !== (state.main && state.main.path) && await readFile(env, path)) {
    throw new HttpError(409, 'A post with this slug already exists in ' + SECTION_LABELS[fields.section]);
  }
  const base = state.main;
  const frontmatter = base && !moving ? splitFrontmatter(base.content).frontmatter : (base ? splitFrontmatter(base.content).frontmatter : '');
  const writeFields = fieldsForWrite(fields, fields.section, base, !moving);
  if (moving && base) {
    const sourceFormat = baseFormat(base, defaultFormat(fields.sourceSection));
    if (!fields.format || fields.format === sourceFormat) writeFields.format = sourceFormat === 'text' && fields.section !== 'til' ? 'markdown' : sourceFormat;
    if (sourceFormat === 'html' && fields.section === 'til') writeFields.format = 'html';
  }
  const content = fileContent(fields.section, moving ? '' : frontmatter, writeFields, { draft: fields.draft, targetSection: '' });
  const label = SECTION_LABELS[fields.section];
  let message;
  if (fields.draft) {
    message = (editing && !moving ? 'Update' : 'Save') + ' ' + label + ' draft: ' + fields.title;
  } else if (moving && editing) {
    message = 'Move ' + SECTION_LABELS[fields.sourceSection] + ' post to ' + label + ': ' + fields.title;
  } else if (editing && state.mainIsDraft) {
    message = 'Publish ' + label + ' post: ' + fields.title;
  } else {
    message = (editing ? 'Update' : 'Add') + ' ' + label + ' post: ' + fields.title;
  }
  const written = await putFile(env, path, content, message, !moving && editing ? state.main.sha : '');
  const cleanup = [];
  if (moving && editing) {
    cleanup.push(await deleteFile(env, state.main.path, state.main.sha, 'Remove moved ' + SECTION_LABELS[fields.sourceSection] + ' post: ' + fields.title));
  }
  if (moving && state.draftEdit && !fields.draft) {
    cleanup.push(await deleteFile(env, state.draftEdit.path, state.draftEdit.sha, 'Remove draft edit: ' + fields.title));
  }
  return stateResponse(fields, {
    section: fields.section,
    sourceSection: fields.sourceSection,
    path,
    sha: written.sha,
    draft: fields.draft,
    hasLiveVersion: !fields.draft,
    hasLivePost: !fields.draft,
    hasDraftEdit: false,
    livePath: path,
    liveSha: written.sha,
    draftPath: '',
    draftSha: '',
  }, { commitUrl: written.commitUrl, cleanupCommitUrls: cleanup.filter(Boolean), kind: fields.draft ? 'draft' : 'live' }, editing ? 200 : 201);
}

async function publishDraftEdit(env, fields, state) {
  const target = state.main;
  const moving = fields.section !== fields.sourceSection;
  if (target) {
    const expected = fields.liveSha || (fields.path === target.path ? fields.sha : '');
    checkStale(expected, target.sha, 'The live post changed on GitHub. Reload and try again.');
  }
  checkStale(fields.draftSha, state.draftEdit.sha, 'The draft edit changed on GitHub. Reload and try again.');
  if (moving && state.targetMain) {
    throw new HttpError(409, 'A post with this slug already exists in ' + SECTION_LABELS[fields.section]);
  }
  const path = moving || !target
    ? newFilePath(fields.section, fields.date, fields.slug)
    : target.path;
  if ((moving || !target) && await readFile(env, path)) {
    throw new HttpError(409, 'A post with this slug already exists in ' + SECTION_LABELS[fields.section]);
  }
  const base = moving ? state.draftEdit : (target || state.draftEdit);
  const { frontmatter } = splitFrontmatter(base.content);
  const writeFields = fieldsForWrite(fields, fields.section, base, !moving);
  const content = fileContent(fields.section, moving ? '' : frontmatter, writeFields, { draft: false, targetSection: '' });
  const label = SECTION_LABELS[fields.section];
  const message = moving
    ? 'Move ' + SECTION_LABELS[fields.sourceSection] + ' post to ' + label + ': ' + fields.title
    : (target ? 'Update' : 'Add') + ' ' + label + ' post: ' + fields.title;
  const written = await putFile(env, path, content, message, !moving && target ? target.sha : '');
  const cleanup = [];
  if (moving && target && target.path !== path) {
    cleanup.push(await deleteFile(env, target.path, target.sha, 'Remove moved ' + SECTION_LABELS[fields.sourceSection] + ' post: ' + fields.title));
  }
  cleanup.push(await deleteFile(env, state.draftEdit.path, state.draftEdit.sha, 'Remove published draft edit: ' + fields.title));
  if (moving && state.targetDraftEdit) {
    cleanup.push(await deleteFile(env, state.targetDraftEdit.path, state.targetDraftEdit.sha, 'Remove draft edit: ' + fields.title));
  }
  return stateResponse(fields, {
    section: fields.section,
    sourceSection: fields.sourceSection,
    path,
    sha: written.sha,
    draft: false,
    hasLiveVersion: true,
    hasLivePost: true,
    hasDraftEdit: false,
    livePath: path,
    liveSha: written.sha,
    draftPath: '',
    draftSha: '',
  }, { commitUrl: written.commitUrl, cleanupCommitUrls: cleanup.filter(Boolean), kind: 'live' }, 200);
}

async function handlePost(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, 'Request body must be JSON');
  }
  const fields = validatePayload(payload || {});
  const state = await loadState(env, fields.sourceSection, fields.section, fields.slug);

  if (fields.draft && state.live) {
    return saveDraftEdit(env, fields, state);
  }
  if (!fields.draft && state.draftEdit) {
    return publishDraftEdit(env, fields, state);
  }
  if (!state.main && !fields.sha && state.draftEdit) {
    throw new HttpError(409, 'A draft edit with this slug already exists');
  }
  return saveMainFile(env, fields, state);
}

async function handle(context) {
  const { request, env } = context;
  try {
    await authorize(request, env);
    if (request.method === 'GET') return await handleGet(request, env);
    if (request.method === 'POST') return await handlePost(request, env);
    return json({ error: 'Method not allowed' }, 405);
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status);
    }
    return json({ error: 'Unexpected server error' }, 500);
  }
}

export const onRequest = handle;
