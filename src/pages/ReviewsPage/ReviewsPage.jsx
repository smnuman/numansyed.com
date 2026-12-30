import React from 'react';
import { Link } from 'react-router-dom';
import { reviews, renderStars } from '../../data/reviews';
import styles from './ReviewsPage.module.css';
import { useSiteConfig } from '../../config/siteConfig';

const ReviewsPage = () => {
  const showReadTime = useSiteConfig().display.readingTime;
  return (
    <div className={styles.reviewsPage + ' container'}>
      <h1 className={styles.pageTitle}>Reviews</h1>
      <p className={styles.pageSubtitle}>My thoughts on books, software, hardware, and more.</p>
      <div className={styles.reviewList}>
        {reviews.length > 0 ? (
          reviews.map((review) => (
            <article key={review.id} className={styles.reviewItem}>
              <h2 className={styles.reviewTitle}>
                <Link to={'/reviews/' + review.slug}>{review.title}</Link>
              </h2>
              <div className={styles.reviewMeta}>
                <span className={styles.reviewCategory}>{review.category}</span>
                <span className={styles.reviewRating}>{renderStars(review.rating)} ({review.rating}/5)</span>
              </div>
              <p className={styles.reviewExcerpt}>{review.excerpt}</p>
              <p className={styles.reviewDate}>
                Reviewed on: {review.date}
                {showReadTime && review.readTime && <span data-read-time>{' · ' + review.readTime}</span>}
              </p>
              <Link to={'/reviews/' + review.slug} className={styles.readMoreLink}>
                Read Full Review &rarr;
              </Link>
            </article>
          ))
        ) : (
          <p>No reviews yet. Check back soon!</p>
        )}
      </div>
    </div>
  );
};

export default ReviewsPage;
