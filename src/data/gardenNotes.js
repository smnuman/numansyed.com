import gardenData from '../generated/gardenNotes.json';

export const gardenNotes = Array.isArray(gardenData?.notes) ? gardenData.notes : [];

export const gardenTopics = [...new Set(gardenNotes.flatMap(note => note.tags))];

export const statusInfo = {
  seedling: { emoji: '\u{1F331}', label: 'Seedling', description: 'Early idea, just planted' },
  budding: { emoji: '\u{1F33F}', label: 'Budding', description: 'Growing, being refined' },
  evergreen: { emoji: '\u{1F333}', label: 'Evergreen', description: 'Mature, well-developed' },
};
