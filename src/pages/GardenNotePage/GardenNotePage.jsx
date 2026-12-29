import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { gardenNotes, getGardenNoteBySlug, statusInfo } from '../../data/gardenNotes';
import styles from './GardenNotePage.module.css';
import ReviewBadge from '../../components/ReviewBadge/ReviewBadge';
import EditLink from '../../components/EditorAuth/EditLink';
import VisibilityNotice from '../../components/VisibilityNotice/VisibilityNotice';
import GiscusComments from '../../components/GiscusComments/GiscusComments';
import NotFoundPage from '../NotFoundPage/NotFoundPage';
import { useSiteConfig } from '../../config/siteConfig';

const GardenNotePage = ({ entry }) => {
  const { slug } = useParams();
  const note = entry || getGardenNoteBySlug(slug);
  const showReadTime = useSiteConfig().display.readingTime;

  if (!note) {
    return <NotFoundPage />;
  }

  const status = statusInfo[note.status];
  const connectedNotes = note.connections
    .map(connSlug => gardenNotes.find(n => n.slug === connSlug))
    .filter(Boolean);

  return (
    <div className={styles.gardenNotePage}>
      <article className={styles.noteContent}>
        <VisibilityNotice visibility={note.visibility} />
        <header className={styles.noteHeader}>
          <div className={`${styles.statusBadge} ${styles[note.status]}`}>
            <span className={styles.statusEmoji}>{status.emoji}</span>
            <span className={styles.statusLabel}>{status.label}</span>
            <span className={styles.statusSep}>&mdash;</span>
            <span className={styles.statusDesc}>{status.description}</span>
          </div>
          <h1 className={styles.noteTitle}>
            {note.title}
            <ReviewBadge visibility={note.visibility} section="garden" slug={note.slug} />
          </h1>
          <div className={styles.metaLine}>
            <span>Last updated: {note.lastUpdated}</span>
            <span className={styles.metaDot}>&middot;</span>
            <span>Planted: {note.created}</span>
            {showReadTime && note.readTime && <span className={styles.metaDot}>&middot;</span>}
            {showReadTime && note.readTime && <span data-read-time>{note.readTime}</span>}
            <EditLink section="garden" slug={note.slug} className={styles.editLink} />
          </div>
        </header>

        <div
          className={styles.noteBody}
          dangerouslySetInnerHTML={{ __html: note.content }}
        />

        <footer className={styles.noteFooter}>
          {note.tags.length > 0 && (
            <div className={styles.tagsSection}>
              {note.tags.map(tag => (
                <Link
                  key={tag}
                  to={`/garden?topic=${encodeURIComponent(tag)}`}
                  className={styles.tag}
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}

          {connectedNotes.length > 0 && (
            <div className={styles.connectionsSection}>
              <h3 className={styles.connectionsTitle}>Connected Notes</h3>
              <div className={styles.connectionsList}>
                {connectedNotes.map(cn => {
                  const cnStatus = statusInfo[cn.status];
                  return (
                    <Link
                      key={cn.slug}
                      to={`/garden/${cn.slug}`}
                      className={styles.connectionCard}
                    >
                      <span className={styles.connectionEmoji}>
                        {cnStatus.emoji}
                      </span>
                      <div className={styles.connectionInfo}>
                        <span className={styles.connectionTitle}>
                          {cn.title}
                        </span>
                        <span className={styles.connectionExcerpt}>
                          {cn.excerpt}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <Link to="/garden" className={styles.backLink}>
            &larr; Back to Garden
          </Link>
        </footer>

        {!entry && <GiscusComments slug={'garden-' + note.slug} section="garden" />}
      </article>
    </div>
  );
};

export default GardenNotePage;
