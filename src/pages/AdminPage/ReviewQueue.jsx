import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { sectionLabel } from '../EditorPage/editorSections';
import { publishHref } from '../../components/ReviewBadge/badgeLabels';
import styles from './AdminPanel.module.css';

export function reviewItemHref(item) {
  if (item.visibility === 'private') return '/edit/' + item.section + '/' + item.slug;
  return '/' + item.section + '/' + item.slug;
}

export const ReviewList = ({ items, part = 'all' }) => {
  if (!items.length) {
    const text = part === 'all' ? 'Nothing is waiting for review. Every post is public.' : 'Nothing in ' + sectionLabel(part) + ' is waiting for review.';
    return <p className={styles.muted}>{text}</p>;
  }
  return (
    <ul className={styles.queue}>
      {items.map((item) => (
        <li key={item.section + '/' + item.slug} className={styles.queueItem} data-review-item={item.visibility}>
          <div className={styles.queueMain}>
            <Link to={reviewItemHref(item)} className={styles.queueTitle}>{item.title || item.slug}</Link>
            <span className={styles.queueMeta}>
              <span className={styles.sectionTag}>{sectionLabel(item.section)}</span>
              <span>{item.displayDate || item.date}</span>
            </span>
          </div>
          <Link to={publishHref(item.section, item.slug)} className={styles.publishButton} data-publish-link="">Publish</Link>
        </li>
      ))}
    </ul>
  );
};

const ReviewQueue = ({ part = 'all', markSignedOut }) => {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/posts?review=1', { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (response.status === 401) markSignedOut();
        if (!response.ok) {
          setError(data.error || 'Could not load the review queue.');
          return;
        }
        setItems(Array.isArray(data.items) ? data.items.filter((item) => item && typeof item.section === 'string' && typeof item.slug === 'string') : []);
      })
      .catch(() => {
        if (!cancelled) setError('Could not reach the editor API.');
      });
    return () => {
      cancelled = true;
    };
  }, [markSignedOut]);

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>{part === 'all' ? 'Review queue' : 'Review queue: ' + sectionLabel(part)}</h2>
      <p className={styles.cardHint}>
        Unlisted and private posts across all sections. Publish opens the post in the editor with Visibility set to
        Public; clicking Publish there makes it public.
      </p>
      {error && <p className={styles.statusError} role="status">{error}</p>}
      {!error && !items && <p className={styles.muted}>Loading...</p>}
      {items && <ReviewList part={part} items={part === 'all' ? items : items.filter((item) => item.section === part)} />}
    </section>
  );
};

export default ReviewQueue;
