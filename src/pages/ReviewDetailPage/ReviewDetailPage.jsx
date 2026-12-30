import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { getReviewBySlug, renderStars } from '../../data/reviews';
import styles from './ReviewDetailPage.module.css';
import ReviewBadge from '../../components/ReviewBadge/ReviewBadge';
import EditLink from '../../components/EditorAuth/EditLink';
import GiscusComments from '../../components/GiscusComments/GiscusComments';
import VisibilityNotice from '../../components/VisibilityNotice/VisibilityNotice';
import NotFoundPage from '../NotFoundPage/NotFoundPage';
import { useSiteConfig } from '../../config/siteConfig';

const ReviewDetailPage = ({ entry }) => {
  const { slug } = useParams();
  const review = entry || getReviewBySlug(slug);
  const showReadTime = useSiteConfig().display.readingTime;

  if (!review) {
    return <NotFoundPage />;
  }

  return (
    <div className={styles.reviewDetailPage}>
      <article className={styles.reviewContent}>
        <VisibilityNotice visibility={review.visibility} />
        <header className={styles.reviewHeader}>
          {review.category && (
            <span className={styles.categoryBadge}>{review.category}</span>
          )}
          <h1 className={styles.reviewTitle}>
            {review.title}
            <ReviewBadge visibility={review.visibility} section="reviews" slug={review.slug} />
          </h1>
          <div className={styles.reviewMeta}>
            <span className={styles.reviewRating} aria-label={'Rating: ' + review.rating + ' out of 5'}>
              <span aria-hidden="true">{renderStars(review.rating)}</span> ({review.rating}/5)
            </span>
            <span className={styles.metaDot}>·</span>
            <span>Reviewed on: {review.date}</span>
            {showReadTime && review.readTime && <span className={styles.metaDot}>·</span>}
            {showReadTime && review.readTime && <span data-read-time>{review.readTime}</span>}
            <EditLink section="reviews" slug={review.slug} className={styles.editLink} />
          </div>
        </header>

        <div
          className={styles.reviewBody}
          dangerouslySetInnerHTML={{ __html: review.contentHtml }}
        />

        <footer className={styles.reviewFooter}>
          <Link to="/reviews" className={styles.backLink}>
            &larr; Back to Reviews
          </Link>
        </footer>

        {!entry && <GiscusComments slug={'review-' + review.slug} section="reviews" />}
      </article>
    </div>
  );
};

export default ReviewDetailPage;
