export const CONFIG_SECTIONS = ['blog', 'findings', 'garden', 'til', 'reviews'];
const HOME_SECTIONS = ['blog', 'garden', 'til'];
const VISIBILITY_CHOICES = ['public', 'unlisted', 'private'];
const EDITOR_MODES = ['rich', 'markdown'];
const SOURCE_DATE_MODES = ['datetime', 'date', 'hidden'];
const SOURCE_TYPE_IDS = ['newsletter', 'course', 'subscription'];
export const SITE_CONFIG_PATH = 'content/site-config.json';

const allOn = (ids) => Object.fromEntries(ids.map((id) => [id, true]));

export const DEFAULT_SITE_CONFIG = Object.freeze({
  writing: { defaultSection: 'til', defaultVisibility: 'public', editorMode: 'rich', spellCheck: true },
  sections: { order: [...CONFIG_SECTIONS], enabled: allOn(CONFIG_SECTIONS), comments: { blog: true, findings: false, garden: false, til: false, reviews: true } },
  display: { home: allOn(HOME_SECTIONS), readingTime: true },
  findings: { showSourceType: true, sourceDate: 'datetime', defaultSourceType: 'newsletter' },
  site: {
    title: 'Numan Syed',
    tagline: 'Software engineer, writer, and chronic tinkerer.',
    intro: 'Software engineer, writer, and chronic tinkerer. Writing about systems programming, developer tooling, and lessons from breaking things.',
    avatarUrl: '',
    social: { github: 'https://github.com', linkedin: 'https://linkedin.com', email: 'hello@numansyed.com' },
  },
  siteInfo: {
    title: 'Numan Syed',
    description: 'Software engineer, writer, and chronic tinkerer.',
    shareImage: '',
    favicon: '/favicon.svg',
    copyright: '',
    language: 'en',
  },
});

export const SITE_URL = 'https://numansyed.com';
const LANGUAGE_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const ASSET_PATH_RE = /^\/[\w./-]+\.(svg|png|ico|jpg|jpeg|webp|gif)$/i;
const IMAGE_EXT_RE = /\.(svg|png|ico|jpg|jpeg|webp|gif)$/i;

export function isAssetRef(value) {
  if (ASSET_PATH_RE.test(value)) return true;
  if (!isHttpsUrl(value)) return false;
  try {
    return IMAGE_EXT_RE.test(new URL(value).pathname);
  } catch {
    return false;
  }
}

export function absoluteAssetUrl(value) {
  return value.startsWith('/') ? SITE_URL + value : value;
}

function assetRef(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  return isAssetRef(trimmed) ? trimmed.slice(0, 300) : fallback;
}

function language(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return LANGUAGE_RE.test(trimmed) ? trimmed : fallback;
}

function normalizeSiteInfo(input) {
  const d = DEFAULT_SITE_CONFIG.siteInfo;
  const info = isObject(input) ? input : {};
  return {
    title: text(info.title, d.title, 80) || d.title,
    description: text(info.description, d.description, 300),
    shareImage: assetRef(info.shareImage, d.shareImage),
    favicon: assetRef(info.favicon, d.favicon) || d.favicon,
    copyright: text(info.copyright, d.copyright, 200),
    language: language(info.language, d.language),
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const bool = (value, fallback) => (typeof value === 'boolean' ? value : fallback);
const pick = (value, list, fallback) => (list.includes(value) ? value : fallback);
const text = (value, fallback, max) => (typeof value === 'string' ? value.trim().slice(0, max) : fallback);

function boolMap(input, defaults) {
  const source = isObject(input) ? input : {};
  return Object.fromEntries(Object.keys(defaults).map((key) => [key, bool(source[key], defaults[key])]));
}

function sectionOrder(value) {
  const list = Array.isArray(value) ? value.filter((id, index) => CONFIG_SECTIONS.includes(id) && value.indexOf(id) === index) : [];
  return [...list, ...CONFIG_SECTIONS.filter((id) => !list.includes(id))];
}

function isHttpsUrl(value) {
  return /^https:\/\/[^\s"<>]+$/.test(value);
}

function link(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  return isHttpsUrl(trimmed) ? trimmed.slice(0, 300) : fallback;
}

function email(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  return EMAIL_RE.test(trimmed) ? trimmed.slice(0, 200) : fallback;
}

function avatar(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  return isHttpsUrl(trimmed) || /^\/[\w./-]+$/.test(trimmed) ? trimmed.slice(0, 300) : fallback;
}

function normalizeSite(input) {
  const d = DEFAULT_SITE_CONFIG.site;
  const site = isObject(input) ? input : {};
  const social = isObject(site.social) ? site.social : {};
  return {
    title: text(site.title, d.title, 80) || d.title,
    tagline: text(site.tagline, d.tagline, 200),
    intro: text(site.intro, d.intro, 400),
    avatarUrl: avatar(site.avatarUrl, d.avatarUrl),
    social: {
      github: link(social.github, d.social.github),
      linkedin: link(social.linkedin, d.social.linkedin),
      email: email(social.email, d.social.email),
    },
  };
}

export function normalizeSiteConfig(input) {
  const d = DEFAULT_SITE_CONFIG;
  const raw = isObject(input) ? input : {};
  const writing = isObject(raw.writing) ? raw.writing : {};
  const sections = isObject(raw.sections) ? raw.sections : {};
  const display = isObject(raw.display) ? raw.display : {};
  const findings = isObject(raw.findings) ? raw.findings : {};
  return {
    writing: {
      defaultSection: pick(writing.defaultSection, CONFIG_SECTIONS, d.writing.defaultSection),
      defaultVisibility: pick(writing.defaultVisibility, VISIBILITY_CHOICES, d.writing.defaultVisibility),
      editorMode: pick(writing.editorMode, EDITOR_MODES, d.writing.editorMode),
      spellCheck: bool(writing.spellCheck, d.writing.spellCheck),
    },
    sections: {
      order: sectionOrder(sections.order),
      enabled: boolMap(sections.enabled, d.sections.enabled),
      comments: boolMap(sections.comments, d.sections.comments),
    },
    display: { home: boolMap(display.home, d.display.home), readingTime: bool(display.readingTime, d.display.readingTime) },
    findings: {
      showSourceType: bool(findings.showSourceType, d.findings.showSourceType),
      sourceDate: pick(findings.sourceDate, SOURCE_DATE_MODES, d.findings.sourceDate),
      defaultSourceType: pick(findings.defaultSourceType, SOURCE_TYPE_IDS, d.findings.defaultSourceType),
    },
    site: normalizeSite(raw.site),
    siteInfo: normalizeSiteInfo(raw.siteInfo),
  };
}

export function validateSiteConfig(input) {
  if (!isObject(input)) return ['Settings must be a JSON object'];
  const errors = [];
  const site = isObject(input.site) ? input.site : {};
  const social = isObject(site.social) ? site.social : {};
  if (typeof site.title === 'string' && !site.title.trim()) errors.push('Profile name cannot be empty');
  const info = isObject(input.siteInfo) ? input.siteInfo : {};
  if (typeof info.title === 'string' && !info.title.trim()) errors.push('Site title cannot be empty');
  for (const [key, label] of [['shareImage', 'Share image'], ['favicon', 'Favicon']]) {
    const value = typeof info[key] === 'string' ? info[key].trim() : '';
    if (value && !isAssetRef(value)) errors.push(label + ' must be an https:// link or a site path ending in an image file, such as /favicon.svg');
  }
  const lang = typeof info.language === 'string' ? info.language.trim() : '';
  if (lang && !LANGUAGE_RE.test(lang)) errors.push('Site language must be a language code such as en or bn');
  for (const key of ['github', 'linkedin']) {
    const value = typeof social[key] === 'string' ? social[key].trim() : '';
    if (value && !isHttpsUrl(value)) errors.push(key === 'github' ? 'GitHub link must start with https://' : 'LinkedIn link must start with https://');
  }
  const mail = typeof social.email === 'string' ? social.email.trim() : '';
  if (mail && !EMAIL_RE.test(mail)) errors.push('Email must look like name@example.com');
  const pic = typeof site.avatarUrl === 'string' ? site.avatarUrl.trim() : '';
  if (pic && avatar(pic, null) === null) errors.push('Avatar image must be an https:// link or a site path such as /avatar.jpg');
  const enabled = isObject(input.sections?.enabled) ? input.sections.enabled : {};
  if (CONFIG_SECTIONS.every((id) => enabled[id] === false)) errors.push('Keep at least one section shown');
  return errors;
}

export function shownSections(config) {
  return config.sections.order.filter((id) => config.sections.enabled[id]);
}

export function commentsOn(config, section) {
  return config.sections.enabled[section] !== false && config.sections.comments[section] === true;
}

export function homeSectionShown(config, id) {
  return config.sections.enabled[id] !== false && config.display.home[id] === true;
}
