import storiesData from '../generated/stories.json';

export const stories = Array.isArray(storiesData?.stories) ? storiesData.stories : [];

export const storyNiches = [...new Set(stories.map((story) => story.niche).filter(Boolean))];

export function getStoryBySlug(slug) {
  return stories.find((story) => story.slug === slug);
}

export function formatStoryDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
