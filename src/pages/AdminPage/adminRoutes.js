import { CONFIG_SECTIONS } from '../../config/siteConfigSchema';
import { sectionLabel } from '../EditorPage/editorSections';

const SETTINGS_PARTS = [
  { id: 'writing', label: 'Writing defaults' },
  { id: 'sections', label: 'Sections' },
  { id: 'display', label: 'Home & display' },
  { id: 'findings', label: 'Findings sources' },
  { id: 'site', label: 'Site info' },
  { id: 'later', label: 'Coming later' },
];

// Profile moved out of the admin panel to its own page at /profile.
export const PROFILE_PATH = '/profile';
const MOVED_PROFILE_PARTS = ['profile', 'site-info'];

const GUIDE_PARTS = [
  { id: 'shortcuts', label: 'Quick shortcuts' },
  { id: 'writing', label: 'Writing and editing' },
  { id: 'signing-in', label: 'Owner browsers' },
  { id: 'publish', label: 'Save Draft and Publish' },
  { id: 'visibility', label: 'Visibility' },
  { id: 'source-dates', label: 'Source dates' },
  { id: 'moving', label: 'Moving a post' },
  { id: 'editor-tips', label: 'Editor tips' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'style', label: 'Style reminder' },
];

export function adminNav(order = CONFIG_SECTIONS) {
  const review = [{ id: 'all', label: 'All sections' }, ...order.map((id) => ({ id, label: sectionLabel(id) }))];
  return [
    { id: 'settings', label: 'Settings', parts: SETTINGS_PARTS },
    { id: 'review', label: 'Review queue', parts: review },
    { id: 'guide', label: 'Guide', parts: GUIDE_PARTS },
  ];
}

export function adminHref(tab, part) {
  const nav = adminNav();
  const entry = nav.find((item) => item.id === tab) || nav[0];
  if (!part || (entry.id === 'review' && part === 'all')) return '/admin/' + entry.id;
  return '/admin/' + entry.id + '/' + part;
}

export function adminLocation(pathname, search = '') {
  const nav = adminNav();
  const legacy = new URLSearchParams(search).get('tab');
  if (pathname === '/admin') {
    if (legacy === 'review' || legacy === 'guide') return { redirect: adminHref(legacy) };
    return { tab: 'settings', part: 'writing' };
  }
  const match = /^\/admin\/([a-z]+)(?:\/([a-z-]+))?\/?$/.exec(pathname);
  const entry = match && nav.find((item) => item.id === match[1]);
  if (!entry) return { redirect: '/admin' };
  if (!match[2]) return { tab: entry.id, part: entry.parts[0].id };
  if (entry.id === 'settings' && MOVED_PROFILE_PARTS.includes(match[2])) {
    return { redirect: PROFILE_PATH };
  }
  if (!entry.parts.some((part) => part.id === match[2]) || (entry.id === 'review' && match[2] === 'all')) {
    return { redirect: adminHref(entry.id) };
  }
  return { tab: entry.id, part: match[2] };
}
