import reviewsData from '../generated/reviews.json';

export const reviews = Array.isArray(reviewsData?.reviews) ? reviewsData.reviews : [];

export const reviewCategories = [...new Set(reviews.map(review => review.category).filter(Boolean))];

export function getReviewBySlug(slug) {
  return reviews.find(review => review.slug === slug);
}

export function renderStars(rating) {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 !== 0;
  const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);
  return '★'.repeat(fullStars) + (halfStar ? '½' : '') + '☆'.repeat(emptyStars);
}
