import gardenData from '../generated/gardenNotes.json';

import { isListed } from './visibility';

export const allGardenNotes = Array.isArray(gardenData?.notes) ? gardenData.notes : [];

export const gardenNotes = allGardenNotes.filter(isListed);

export function getGardenNoteBySlug(slug) {
  return allGardenNotes.find((note) => note.slug === slug);
}

export const gardenTopics = [...new Set(gardenNotes.flatMap(note => note.tags))];

export const statusInfo = {
  seedling: { emoji: '\u{1F331}', label: 'Seedling', description: 'Early idea, just planted' },
  budding: { emoji: '\u{1F33F}', label: 'Budding', description: 'Growing, being refined' },
  evergreen: { emoji: '\u{1F333}', label: 'Evergreen', description: 'Mature, well-developed' },
};
