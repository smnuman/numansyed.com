import tilData from '../generated/tilEntries.json';

import { isListed } from './visibility';

export const allTilEntries = Array.isArray(tilData?.entries) ? tilData.entries : [];

export const tilEntries = allTilEntries.filter(isListed);

export function getTilEntryBySlug(slug) {
  return allTilEntries.find((entry) => entry.slug === slug);
}

export const tilTopics = [...new Set(tilEntries.flatMap(entry => entry.tags))];
