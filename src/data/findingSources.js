const TYPES = {
  newsletter: { short: 'NL', label: 'Newsletter' },
  course: { short: 'C', label: 'Course' },
  subscription: { short: 'S', label: 'Subscription' },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function sourceType(type) {
  return TYPES[type] || TYPES.newsletter;
}

export function formatSourceDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
  if (!match) return '';
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return '';
  return Number(match[3]) + ' ' + month + ' ' + match[1];
}

export function sourceLabel(source) {
  return [source.newsletter, source.subject].filter(Boolean).join(' — ') || 'Source';
}
