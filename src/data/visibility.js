export function isListed(item) {
  return !item.visibility || item.visibility === 'public';
}
