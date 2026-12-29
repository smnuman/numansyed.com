const LABELS = {
  unlisted: 'Unlisted',
  private: 'Private',
};

export function reviewBadgeLabel(visibility) {
  return LABELS[visibility] || '';
}

export function publishHref(section, slug) {
  return '/edit/' + encodeURIComponent(section) + '/' + encodeURIComponent(slug) + '?visibility=public';
}
