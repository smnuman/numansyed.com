import findingsData from '../generated/findings.json';

export const findings = Array.isArray(findingsData?.findings) ? findingsData.findings : [];

export const findingNiches = [...new Set(findings.map((finding) => finding.niche).filter(Boolean))];

export function getFindingBySlug(slug) {
  return findings.find((finding) => finding.slug === slug);
}

export function formatFindingDate(isoDate) {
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
