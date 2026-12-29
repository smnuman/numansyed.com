export const VISIBILITIES = ['public', 'unlisted', 'private'];

export function readVisibility(data, file) {
  const raw = data ? data.visibility : undefined;
  if (raw == null || raw === '') return 'public';
  const value = String(raw).trim().toLowerCase();
  if (VISIBILITIES.includes(value)) return value;
  console.warn(`warning: ${file}: unknown visibility "${raw}", treating it as public`);
  return 'public';
}

export function includePrivate(env = process.env) {
  const branch = env.CF_PAGES_BRANCH || '';
  if (branch === 'main') return false;
  return Boolean(branch) || env.NS_INCLUDE_PRIVATE === '1';
}

export function keepEntry(entry) {
  return entry.visibility !== 'private' || includePrivate();
}
