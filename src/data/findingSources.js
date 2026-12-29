import { formatDay, formatSourceDateTime, parseSourceDate } from './sourceDate.js';

const TYPES = {
  newsletter: { short: 'NL', label: 'Newsletter' },
  course: { short: 'C', label: 'Course' },
  subscription: { short: 'S', label: 'Subscription' },
};

export function sourceType(type, fallback = 'newsletter') {
  return TYPES[type] || TYPES[fallback] || TYPES.newsletter;
}

export function sourceDateText(value, zone, mode = 'datetime') {
  if (mode === 'hidden') return '';
  return mode === 'date' ? formatSourceDate(value) : formatSourceDateTime(value, zone);
}

export function formatSourceDate(value) {
  const parsed = parseSourceDate(value);
  return parsed ? formatDay(parsed.date) : '';
}

export { formatSourceDateTime };

export function sourceLabel(source) {
  return [source.newsletter, source.subject].filter(Boolean).join(' — ') || 'Source';
}
