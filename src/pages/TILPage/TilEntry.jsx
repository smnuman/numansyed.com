import React from 'react';
import { Link } from 'react-router-dom';
import ReviewBadge from '../../components/ReviewBadge/ReviewBadge';
import EditLink from '../../components/EditorAuth/EditLink';
import styles from './TILPage.module.css';

const renderContentWithInlineCode = (content) => {
  if (!content) return null;
  return content.split('`').map((part, index) => (
    index % 2 === 0
      ? <React.Fragment key={index}>{part}</React.Fragment>
      : <code key={index} className={styles.inlineCode}>{part}</code>
  ));
};

const TilEntry = ({ entry }) => (
  <article className={styles.entryItem}>
    <span className={styles.entryDate}>
      {entry.date}
      <EditLink section="til" slug={entry.slug} className={styles.editLink} />
    </span>
    <h2 className={styles.entryTitle}>
      {entry.title}
      <ReviewBadge visibility={entry.visibility} section="til" slug={entry.slug} />
    </h2>
    <p className={styles.entryContent}>
      {renderContentWithInlineCode(entry.content)}
    </p>
    <div className={styles.entryFooter}>
      <div className={styles.tags}>
        {entry.tags.map((tag) => (
          <Link key={tag} to={`/til?topic=${encodeURIComponent(tag)}`} className={styles.tag}>
            {tag}
          </Link>
        ))}
      </div>
    </div>
  </article>
);

export default TilEntry;
