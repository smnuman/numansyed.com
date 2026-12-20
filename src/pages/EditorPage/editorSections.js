export const SECTIONS = [
  { id: 'blog', label: 'Blog', path: '/blog' },
  { id: 'findings', label: 'Findings', path: '/findings' },
  { id: 'garden', label: 'Garden', path: '/garden' },
  { id: 'til', label: 'Today I learned', path: '/til' },
  { id: 'reviews', label: 'Reviews', path: '/reviews' },
];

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
