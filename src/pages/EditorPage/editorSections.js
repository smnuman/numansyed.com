export const SECTIONS = [
  { id: 'blog', label: 'Blog', path: '/blog' },
  { id: 'findings', label: 'Findings', path: '/findings' },
  { id: 'garden', label: 'Garden', path: '/garden' },
  { id: 'til', label: 'Today I learned', path: '/til' },
  { id: 'reviews', label: 'Reviews', path: '/reviews' },
];

export const VISIBILITY_OPTIONS = [
  { id: 'public', label: 'Public' },
  { id: 'unlisted', label: 'Unlisted' },
  { id: 'private', label: 'Private' },
];

export function normalizeVisibility(value) {
  return VISIBILITY_OPTIONS.some((option) => option.id === value) ? value : 'public';
}

export const SECTION_IDS = SECTIONS.map((section) => section.id);

export function sectionLabel(id) {
  const found = SECTIONS.find((section) => section.id === id);
  return found ? found.label : id;
}

export function authMessage(status) {
  if (status === 401) {
    return 'You are signed out. Sign in with GitHub to use the editor.';
  }
  if (status === 503) {
    return 'Editor is not configured yet.';
  }
  return '';
}

export const WRITE_MENU_SECTIONS = SECTIONS.map((section) => ({
  id: section.id,
  label: section.label,
  to: '/write?section=' + section.id,
}));

export const WRITE_SECTION_KEY = 'editor_write_section';
export const WRITE_SECTION_EVENT = 'editor-write-section-change';
export const DEFAULT_WRITE_SECTION = 'til';

export function readWriteSection() {
  try {
    const stored = window.sessionStorage.getItem(WRITE_SECTION_KEY);
    return SECTION_IDS.includes(stored) ? stored : DEFAULT_WRITE_SECTION;
  } catch {
    return DEFAULT_WRITE_SECTION;
  }
}

function announceWriteSection(section) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WRITE_SECTION_EVENT, { detail: section }));
  }
}

export function rememberWriteSection(section) {
  if (!SECTION_IDS.includes(section)) return;
  try {
    window.sessionStorage.setItem(WRITE_SECTION_KEY, section);
  } catch {
    return;
  }
  announceWriteSection(section);
}

export function clearWriteSection() {
  try {
    window.sessionStorage.removeItem(WRITE_SECTION_KEY);
  } catch {
    return;
  }
  announceWriteSection(DEFAULT_WRITE_SECTION);
}

export function newPostSection(querySection, storedSection) {
  if (SECTION_IDS.includes(querySection)) return querySection;
  return SECTION_IDS.includes(storedSection) ? storedSection : DEFAULT_WRITE_SECTION;
}

export function editRouteSection(routeSection) {
  return routeSection && SECTION_IDS.includes(routeSection) ? routeSection : 'blog';
}
