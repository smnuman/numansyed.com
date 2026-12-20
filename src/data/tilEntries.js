import tilData from '../generated/tilEntries.json';

export const tilEntries = Array.isArray(tilData?.entries) ? tilData.entries : [];

export const tilTopics = [...new Set(tilEntries.flatMap(entry => entry.tags))];
