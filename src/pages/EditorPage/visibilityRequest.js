import { VISIBILITY_OPTIONS } from './editorSections';

export function requestedVisibilityChange(requested, current) {
  if (!VISIBILITY_OPTIONS.some((option) => option.id === requested)) return '';
  return requested === current ? '' : requested;
}

export function pendingVisibilityText(visibility) {
  const option = VISIBILITY_OPTIONS.find((item) => item.id === visibility);
  return 'Visibility is set to ' + option.label + ' but not saved yet. Press Publish to make the change live.';
}
