export const NEW_NICHE = '__new__';

function cleanNiche(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function nicheKey(value) {
  return value.toLocaleLowerCase('en');
}

function compareNiches(a, b) {
  return a.localeCompare(b, 'en', { sensitivity: 'base' }) || a.localeCompare(b, 'en');
}

export function nicheOptions(niches, current) {
  const seen = new Map();
  const candidates = [...(Array.isArray(niches) ? niches : []), current];
  for (const candidate of candidates) {
    const niche = cleanNiche(candidate);
    if (!niche || niche === NEW_NICHE) continue;
    const key = nicheKey(niche);
    if (!seen.has(key)) seen.set(key, niche);
  }
  return [...seen.values()].sort(compareNiches);
}

export function matchNiche(options, value) {
  const niche = cleanNiche(value);
  if (!niche) return '';
  const key = nicheKey(niche);
  return options.find((option) => nicheKey(option) === key) || niche;
}

export function resolveNiche(creating, newNiche, selected) {
  if (creating) {
    const niche = cleanNiche(newNiche);
    return niche === NEW_NICHE ? '' : niche;
  }
  const niche = cleanNiche(selected);
  return niche === NEW_NICHE ? '' : niche;
}
