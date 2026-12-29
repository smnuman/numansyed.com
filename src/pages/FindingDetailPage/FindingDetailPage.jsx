import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { getFindingBySlug, formatFindingDate } from '../../data/findings';
import styles from './FindingDetailPage.module.css';
import EditLink from '../../components/EditorAuth/EditLink';
import VisibilityNotice from '../../components/VisibilityNotice/VisibilityNotice';
import NotFoundPage from '../NotFoundPage/NotFoundPage';

const FindingDetailPage = () => {
  const { slug } = useParams();
  const finding = getFindingBySlug(slug);

  if (!finding) {
    return <NotFoundPage />;
  }

  return (
    <div className={styles.storyPage}>
      <article className={styles.storyContent}>
        <VisibilityNotice visibility={finding.visibility} />
        <header className={styles.storyHeader}>
          <Link
            to={`/findings?niche=${encodeURIComponent(finding.niche)}`}
            className={styles.nicheBadge}
          >
            {finding.niche}
          </Link>
          <h1 className={styles.storyTitle}>{finding.title}</h1>
          <div className={styles.metaLine}>
            <span>{formatFindingDate(finding.date)}</span>
            <EditLink section="findings" slug={finding.slug} className={styles.editLink} />
          </div>
        </header>

        <div
          className={styles.storyBody}
          dangerouslySetInnerHTML={{ __html: finding.html }}
        />

        <footer className={styles.storyFooter}>
          {finding.tags?.length > 0 && (
            <div className={styles.tagsSection}>
              {finding.tags.map((tag) => (
                <span key={tag} className={styles.tag}>{tag}</span>
              ))}
            </div>
          )}

          {finding.sources?.length > 0 && (
            <div className={styles.sourcesSection}>
              <h2 className={styles.sourcesTitle}>Sources</h2>
              <ul className={styles.sourcesList}>
                {finding.sources.map((source, index) => {
                  const label = [source.newsletter, source.subject]
                    .filter(Boolean)
                    .join(' — ') || 'Source';
                  return (
                    <li key={`${label}-${index}`} className={styles.sourceItem}>
                      {source.url ? (
                        <a
                          href={source.url}
                          className={styles.sourceLink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {label}
                        </a>
                      ) : (
                        <span className={styles.sourceText}>{label}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <Link to="/findings" className={styles.backLink}>
            &larr; Back to Findings
          </Link>
        </footer>
      </article>
    </div>
  );
};

export default FindingDetailPage;
