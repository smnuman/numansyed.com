import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { getFindingBySlug, formatFindingDate } from '../../data/findings';
import styles from './FindingDetailPage.module.css';
import EditLink from '../../components/EditorAuth/EditLink';
import VisibilityNotice from '../../components/VisibilityNotice/VisibilityNotice';
import ReviewBadge from '../../components/ReviewBadge/ReviewBadge';
import FindingSources from './FindingSources';
import GiscusComments from '../../components/GiscusComments/GiscusComments';
import NotFoundPage from '../NotFoundPage/NotFoundPage';
import { useSiteConfig } from '../../config/siteConfig';

const FindingDetailPage = ({ entry }) => {
  const { slug } = useParams();
  const finding = entry || getFindingBySlug(slug);
  const showReadTime = useSiteConfig().display.readingTime;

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
          <h1 className={styles.storyTitle}>
            {finding.title}
            <ReviewBadge visibility={finding.visibility} section="findings" slug={finding.slug} />
          </h1>
          <div className={styles.metaLine}>
            <span>{formatFindingDate(finding.date)}</span>
            {showReadTime && finding.readTime && <span className={styles.metaDot}>·</span>}
            {showReadTime && finding.readTime && <span data-read-time>{finding.readTime}</span>}
            <EditLink section="findings" slug={finding.slug} className={styles.editLink} />
          </div>
        </header>

        {finding.image && (
          <figure className={styles.headerFigure}>
            <img
              className={finding.imageDark ? styles.themeLight : undefined}
              src={finding.image}
              alt={finding.imageAlt}
              width="1400"
              height="720"
              decoding="async"
            />
            {finding.imageDark && (
              <img
                className={styles.themeDark}
                src={finding.imageDark}
                alt={finding.imageAlt}
                width="1400"
                height="720"
                decoding="async"
              />
            )}
          </figure>
        )}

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

          <FindingSources sources={finding.sources} />

          <Link to="/findings" className={styles.backLink}>
            &larr; Back to Findings
          </Link>
        </footer>

        {!entry && <GiscusComments slug={'finding-' + finding.slug} section="findings" />}
      </article>
    </div>
  );
};

export default FindingDetailPage;
