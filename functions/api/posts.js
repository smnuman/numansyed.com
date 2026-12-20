const REPO = 'smnuman/numansyed.com';
const BRANCH = 'main';
const CONTENT_DIR = 'content/blog';
const DRAFTS_DIR = 'content/blog/.drafts';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PATH_RE = /^content\/blog\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+\.md$/;
const SHA_RE = /^[0-9a-f]{40}$/;
const MAX_BODY_CHARS = 200000;
const CERT_TTL_MS = 10 * 60 * 1000;
const CLOCK_SKEW_S = 60;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MANAGED_KEYS = new Set([
  'title', 'slug', 'date', 'display_date', 'excerpt', 'tags', 'read_time', 'format', 'draft',
]);

const certCache = new Map();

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

function teamDomain(value) {
  return String(value).trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

function base64UrlToBytes(input) {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    throw new HttpError(401, 'Malformed access token');
  }
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJsonSegment(segment) {
  try {
    return JSON.parse(new TextDecoder().decode(base64UrlToBytes(segment)));
  } catch {
    throw new HttpError(401, 'Malformed access token');
  }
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

async function loadCerts(domain) {
  const cached = certCache.get(domain);
  if (cached && Date.now() - cached.fetchedAt < CERT_TTL_MS) {
    return cached.keys;
  }
  const response = await fetch('https://' + domain + '/cdn-cgi/access/certs');
  if (!response.ok) {
    throw new HttpError(503, 'Could not load Cloudflare Access signing keys');
  }
  const body = await response.json();
  const keys = Array.isArray(body?.keys) ? body.keys : [];
  certCache.set(domain, { keys, fetchedAt: Date.now() });
  return keys;
}

async function verifySignature(jwk, signingInput, signature) {
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  return crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    signature,
    new TextEncoder().encode(signingInput),
  );
}

function checkClaims(claims, domain, audience) {
  const now = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(audience)) {
    throw new HttpError(401, 'Access token audience mismatch');
  }
  if (claims.iss !== 'https://' + domain) {
    throw new HttpError(401, 'Access token issuer mismatch');
  }
  if (typeof claims.exp !== 'number' || claims.exp <= now - CLOCK_SKEW_S) {
    throw new HttpError(401, 'Access token expired');
  }
  if (claims.nbf !== undefined && (typeof claims.nbf !== 'number' || claims.nbf > now + CLOCK_SKEW_S)) {
    throw new HttpError(401, 'Access token not yet valid');
  }
}

async function verifyAccessJwt(token, domain, audience) {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new HttpError(401, 'Malformed access token');
  }
  const header = decodeJsonSegment(parts[0]);
  const claims = decodeJsonSegment(parts[1]);
  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new HttpError(401, 'Unsupported access token');
  }
  const keys = await loadCerts(domain);
  const jwk = keys.find((key) => key.kid === header.kid && key.kty === 'RSA');
  if (!jwk) {
    throw new HttpError(401, 'Unknown access token signing key');
  }
  let valid = false;
  try {
    valid = await verifySignature(jwk, parts[0] + '.' + parts[1], base64UrlToBytes(parts[2]));
  } catch {
    valid = false;
  }
  if (!valid) {
    throw new HttpError(401, 'Invalid access token signature');
  }
  checkClaims(claims || {}, domain, audience);
}

async function authorize(request, env) {
  if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD || !env.GITHUB_TOKEN) {
    throw new HttpError(503, 'Editor API is not configured');
  }
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) {
    throw new HttpError(401, 'Cloudflare Access sign-in required');
  }
  await verifyAccessJwt(token.trim(), teamDomain(env.CF_ACCESS_TEAM_DOMAIN), env.CF_ACCESS_AUD);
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

async function listBlogFiles(env) {
  const response = await github(env, '/contents/' + CONTENT_DIR + '?ref=' + BRANCH);
  if (response.status === 404) return [];
  if (!response.ok) {
    throw new HttpError(502, 'Could not list blog posts on GitHub');
  }
  const entries = await response.json();
  return markdownFiles(entries);
}

function markdownFiles(entries) {
  return (Array.isArray(entries) ? entries : []).filter(
    (entry) => entry.type === 'file' && entry.name.endsWith('.md') && !entry.name.startsWith('.'),
  );
}

async function listDraftEditFiles(env) {
  const response = await github(env, '/contents/' + DRAFTS_DIR + '?ref=' + BRANCH);
  if (response.status === 404) return [];
  if (!response.ok) {
    throw new HttpError(502, 'Could not list draft edits on GitHub');
  }
  return markdownFiles(await response.json());
}

function draftEditPath(slug) {
  return DRAFTS_DIR + '/' + slug + '.md';
}

async function readFile(env, path) {
  const response = await github(env, '/contents/' + encodePath(path) + '?ref=' + BRANCH);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new HttpError(502, 'Could not read the blog post from GitHub');
  }
  const file = await response.json();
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

function frontmatterSlug(content, path) {
  const { frontmatter } = splitFrontmatter(content);
  const line = frontmatter.split(/\r?\n/).find((entry) => /^slug\s*:/.test(entry));
  const slug = line ? unquote(line.replace(/^slug\s*:/, '')) : '';
  return slug || slugFromPath(path);
}

function frontmatterValue(frontmatter, key) {
  const line = frontmatter.split(/\r?\n/).find((entry) => new RegExp('^' + key + '\\s*:').test(entry));
  return line ? unquote(line.replace(new RegExp('^' + key + '\\s*:'), '')) : '';
}

function isDraftContent(content) {
  const { frontmatter } = splitFrontmatter(content);
  return frontmatterValue(frontmatter, 'draft').toLowerCase() === 'true';
}

function frontmatterTags(frontmatter) {
  const block = frontmatterBlocks(frontmatter).find((entry) => entry.key === 'tags');
  if (!block) return [];
  const inline = block.lines[0].replace(/^tags\s*:/, '').trim();
  if (inline.startsWith('[')) {
    return inline.slice(1, -1).split(',').map(unquote).filter(Boolean);
  }
  if (inline) return inline.split(',').map(unquote).filter(Boolean);
  return block.lines.slice(1).map((line) => line.replace(/^\s*-\s*/, '')).map(unquote).filter(Boolean);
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

function yamlString(value) {
  return '"' + String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ') + '"';
}

function displayDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return MONTHS[month - 1] + ' ' + day + ', ' + year;
}

function readTime(body, format) {
  const text = format === 'html' ? body.replace(/<[^>]+>/g, ' ') : body;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200)) + ' min read';
}

function buildFrontmatter(existing, fields) {
  const blocks = existing ? frontmatterBlocks(existing) : [];
  const hadDisplayDate = blocks.some((block) => block.key === 'display_date');
  const kept = blocks.filter((block) => !MANAGED_KEYS.has(block.key) && block.key !== '');
  const keptReadTime = blocks.find((block) => block.key === 'read_time');
  const lines = [
    'title: ' + yamlString(fields.title),
    'slug: ' + yamlString(fields.slug),
    'date: ' + fields.date,
  ];
  if (!existing || hadDisplayDate) {
    lines.push('display_date: ' + yamlString(displayDate(fields.date)));
  }
  if (!existing) {
    lines.push('author: "Numan Syed"');
  }
  if (keptReadTime) {
    lines.push(...keptReadTime.lines);
  } else {
    lines.push('read_time: ' + yamlString(readTime(fields.body, fields.format)));
  }
  lines.push('excerpt: ' + yamlString(fields.excerpt));
  if (fields.tags.length > 0) {
    lines.push('tags:');
    for (const tag of fields.tags) lines.push('  - ' + yamlString(tag));
  } else {
    lines.push('tags: []');
  }
  for (const block of kept) lines.push(...block.lines);
  if (fields.format === 'html') lines.push('format: html');
  if (fields.draft) lines.push('draft: true');
  return '---\n' + lines.join('\n') + '\n---\n';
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

function optionalSha(value) {
  const sha = value ? String(value) : '';
  if (sha && !SHA_RE.test(sha)) {
    throw new HttpError(400, 'Invalid file version');
  }
  return sha;
}

function validatePayload(payload) {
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
  const sha = payload.sha ? String(payload.sha) : '';
  if (sha && !SHA_RE.test(sha)) {
    throw new HttpError(400, 'Invalid file version');
  }
  const path = payload.path ? String(payload.path) : '';
  if (path && (!PATH_RE.test(path) || path.includes('..'))) {
    throw new HttpError(400, 'Invalid file path');
  }
  if (sha && !path) {
    throw new HttpError(400, 'Editing a post requires its file path');
  }
  return {
    slug,
    date,
    title,
    body: body.replace(/\r\n/g, '\n'),
    excerpt: String(payload.excerpt ?? '').trim(),
    tags: normalizeTags(payload.tags),
    format: payload.format === 'html' ? 'html' : 'markdown',
    draft: payload.draft === true || payload.draft === 'true',
    sha,
    path,
    liveSha: optionalSha(payload.liveSha),
    draftSha: optionalSha(payload.draftSha),
  };
}

async function findBySlug(env, slug) {
  const files = await listBlogFiles(env);
  const direct = files.filter((file) => slugFromPath(file.path) === slug);
  const rest = files.filter((file) => slugFromPath(file.path) !== slug);
  for (const file of [...direct, ...rest]) {
    const loaded = await readFile(env, file.path);
    if (loaded && frontmatterSlug(loaded.content, loaded.path) === slug) {
      return loaded;
    }
  }
  return null;
}

function summarizeDraft(file) {
  const { frontmatter } = splitFrontmatter(file.content);
  const date = frontmatterValue(frontmatter, 'date');
  return {
    slug: frontmatterSlug(file.content, file.path),
    title: frontmatterValue(frontmatter, 'title'),
    date,
    displayDate: frontmatterValue(frontmatter, 'display_date') || (DATE_RE.test(date) ? displayDate(date) : date),
    excerpt: frontmatterValue(frontmatter, 'excerpt'),
    tags: frontmatterTags(frontmatter),
    path: file.path,
    sha: file.sha,
    kind: file.kind,
  };
}

async function listDrafts(env) {
  const [files, editFiles] = await Promise.all([listBlogFiles(env), listDraftEditFiles(env)]);
  const [loaded, loadedEdits] = await Promise.all([
    Promise.all(files.map((file) => readFile(env, file.path))),
    Promise.all(editFiles.map((file) => readFile(env, file.path))),
  ]);
  const drafts = [
    ...loaded.filter((file) => file && isDraftContent(file.content)).map((file) => summarizeDraft({ ...file, kind: 'draft' })),
    ...loadedEdits.filter(Boolean).map((file) => summarizeDraft({ ...file, kind: 'edit' })),
  ];
  drafts.sort((a, b) => {
    if (a.date === b.date) return a.slug.localeCompare(b.slug);
    return a.date < b.date ? 1 : -1;
  });
  return json({ drafts });
}

async function loadSlugState(env, slug) {
  const [main, draftEdit] = await Promise.all([
    findBySlug(env, slug),
    readFile(env, draftEditPath(slug)),
  ]);
  const mainIsDraft = Boolean(main) && isDraftContent(main.content);
  return { main, draftEdit, mainIsDraft, live: main && !mainIsDraft ? main : null };
}

async function handleGet(request, env) {
  const params = new URL(request.url).searchParams;
  if (params.get('drafts') === '1') {
    return listDrafts(env);
  }
  const slug = params.get('slug') || '';
  if (!SLUG_RE.test(slug)) {
    throw new HttpError(400, 'Slug must use lowercase letters, numbers, and single hyphens');
  }
  const state = await loadSlugState(env, slug);
  const source = state.draftEdit || state.main;
  if (!source) {
    throw new HttpError(404, 'No blog post found for this slug');
  }
  return json({
    path: source.path,
    sha: source.sha,
    content: source.content,
    draft: state.draftEdit ? true : state.mainIsDraft,
    hasLiveVersion: Boolean(state.live),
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
    throw new HttpError(409, 'The draft edit changed on GitHub. Reload and try again.');
  }
  if (!response.ok) {
    throw new HttpError(502, 'The post was published, but the draft edit could not be removed');
  }
  const result = await response.json();
  return result.commit?.html_url || '';
}

function fileContent(frontmatter, fields, draft) {
  return buildFrontmatter(frontmatter, { ...fields, draft }) + '\n' + trimBlankLines(fields.body) + '\n';
}

function stateResponse(fields, state, extra, status) {
  return json({ ok: true, slug: fields.slug, ...state, ...extra }, status);
}

async function saveDraftEdit(env, fields, state) {
  const path = draftEditPath(fields.slug);
  const existing = state.draftEdit;
  if (existing && fields.draftSha && fields.draftSha !== existing.sha) {
    throw new HttpError(409, 'The draft edit changed on GitHub. Reload and try again.');
  }
  if (fields.liveSha && fields.liveSha !== state.live.sha) {
    throw new HttpError(409, 'The live post changed on GitHub. Reload and try again.');
  }
  const base = existing || state.live;
  const { frontmatter } = splitFrontmatter(base.content);
  const format = frontmatterValue(frontmatter, 'format') === 'html' ? 'html' : fields.format;
  const content = fileContent(frontmatter, { ...fields, format }, false);
  const message = (existing ? 'Update' : 'Save') + ' draft edit: ' + fields.title;
  const written = await putFile(env, path, content, message, existing ? existing.sha : '');
  return stateResponse(fields, {
    path,
    sha: written.sha,
    draft: true,
    hasLiveVersion: true,
    hasDraftEdit: true,
    livePath: state.live.path,
    liveSha: state.live.sha,
    draftPath: path,
    draftSha: written.sha,
  }, { commitUrl: written.commitUrl, kind: 'edit' }, existing ? 200 : 201);
}

async function saveMainFile(env, fields, state) {
  const editing = Boolean(state.main);
  if (editing && !fields.sha && !fields.liveSha) {
    throw new HttpError(409, 'A post with this slug already exists');
  }
  if (editing) {
    const expected = fields.liveSha || fields.sha;
    if (expected && expected !== state.main.sha) {
      throw new HttpError(409, 'The post changed on GitHub. Reload and try again.');
    }
    if (fields.sha && fields.path && fields.path !== state.main.path && fields.path !== draftEditPath(fields.slug)) {
      throw new HttpError(409, 'The post file does not match this slug');
    }
  } else {
    const newPath = CONTENT_DIR + '/' + fields.date + '-' + fields.slug + '.md';
    if (await readFile(env, newPath)) {
      throw new HttpError(409, 'A post with this slug already exists');
    }
  }
  const path = editing ? state.main.path : CONTENT_DIR + '/' + fields.date + '-' + fields.slug + '.md';
  const frontmatter = editing ? splitFrontmatter(state.main.content).frontmatter : '';
  const format = editing ? fields.format : 'markdown';
  const content = fileContent(frontmatter, { ...fields, format }, fields.draft);
  let message;
  if (fields.draft) {
    message = (editing ? 'Update' : 'Save') + ' blog draft: ' + fields.title;
  } else if (editing && state.mainIsDraft) {
    message = 'Publish blog post: ' + fields.title;
  } else {
    message = (editing ? 'Update' : 'Add') + ' blog post: ' + fields.title;
  }
  const written = await putFile(env, path, content, message, editing ? state.main.sha : '');
  return stateResponse(fields, {
    path,
    sha: written.sha,
    draft: fields.draft,
    hasLiveVersion: !fields.draft,
    hasDraftEdit: false,
    livePath: path,
    liveSha: written.sha,
    draftPath: '',
    draftSha: '',
  }, { commitUrl: written.commitUrl, kind: fields.draft ? 'draft' : 'live' }, editing ? 200 : 201);
}

async function publishDraftEdit(env, fields, state) {
  const target = state.main;
  if (target) {
    const expected = fields.liveSha || (fields.path === target.path ? fields.sha : '');
    if (expected && expected !== target.sha) {
      throw new HttpError(409, 'The live post changed on GitHub. Reload and try again.');
    }
  }
  if (fields.draftSha && fields.draftSha !== state.draftEdit.sha) {
    throw new HttpError(409, 'The draft edit changed on GitHub. Reload and try again.');
  }
  const path = target ? target.path : CONTENT_DIR + '/' + fields.date + '-' + fields.slug + '.md';
  const base = target || state.draftEdit;
  const { frontmatter } = splitFrontmatter(base.content);
  const content = fileContent(frontmatter, fields, false);
  const message = (target ? 'Update' : 'Add') + ' blog post: ' + fields.title;
  const written = await putFile(env, path, content, message, target ? target.sha : '');
  const cleanupUrl = await deleteFile(
    env,
    state.draftEdit.path,
    state.draftEdit.sha,
    'Remove published draft edit: ' + fields.title,
  );
  return stateResponse(fields, {
    path,
    sha: written.sha,
    draft: false,
    hasLiveVersion: true,
    hasDraftEdit: false,
    livePath: path,
    liveSha: written.sha,
    draftPath: '',
    draftSha: '',
  }, { commitUrl: written.commitUrl, cleanupCommitUrl: cleanupUrl, kind: 'live' }, 200);
}

async function handlePost(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, 'Request body must be JSON');
  }
  const fields = validatePayload(payload || {});
  const state = await loadSlugState(env, fields.slug);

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
