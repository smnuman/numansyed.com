import { formatDay, formatSourceDateTime, parseSourceDate } from './sourceDate.js';

const TYPES = {
  newsletter: { short: 'NL', label: 'Newsletter' },
  course: { short: 'C', label: 'Course' },
  subscription: { short: 'S', label: 'Subscription' },
};

export function sourceType(type) {
  return TYPES[type] || TYPES.newsletter;
}

export function formatSourceDate(value) {
  const parsed = parseSourceDate(value);
  return parsed ? formatDay(parsed.date) : '';
}

export { formatSourceDateTime };

export function sourceLabel(source) {
  return [source.newsletter, source.subject].filter(Boolean).join(' — ') || 'Source';
}
