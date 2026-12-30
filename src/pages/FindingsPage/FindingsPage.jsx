import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { findings, findingNiches, formatFindingDate } from '../../data/findings';
import styles from './FindingsPage.module.css';
import { useSiteConfig } from '../../config/siteConfig';

const StoryMeta = ({ finding, showReadTime }) => (
  <div className={styles.storyMeta}>
    <span className={styles.storyDate}>{formatFindingDate(finding.date)}</span>
    <span className={styles.metaDot}>·</span>
    {showReadTime && finding.readTime && <span data-read-time>{finding.readTime}</span>}
    {showReadTime && finding.readTime && <span className={styles.metaDot}>·</span>}
    <Link to={`/findings?niche=${encodeURIComponent(finding.niche)}`} className={styles.storyNiche}>
      {finding.niche}
    </Link>
  </div>
);

const FindingsPage = () => {
  const [searchParams] = useSearchParams();
  const niche = searchParams.get('niche');
  const showReadTime = useSiteConfig().display.readingTime;

  const filteredFindings = niche
    ? findings.filter((finding) => finding.niche === niche)
    : findings;

  return (
    <div className={styles.storiesPage}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>
          {niche ? `${niche} Findings` : 'Findings'}
        </h1>
        <p className={styles.pageSubtitle}>
          Newsletter digests, written as short notes worth keeping.
        </p>
        {niche && (
          <Link to="/findings" className={styles.clearFilter}>
            View all findings
          </Link>
        )}
      </header>

      {findingNiches.length > 0 && (
        <div className={styles.nicheFilters}>
          <Link
            to="/findings"
            className={styles.nicheLink}
            style={!niche ? {
              color: 'var(--color-accent)',
              borderColor: 'var(--color-accent)',
            } : undefined}
          >
            All
          </Link>
          {findingNiches.map((item) => (
            <Link
              key={item}
              to={`/findings?niche=${encodeURIComponent(item)}`}
              className={styles.nicheLink}
              style={niche === item ? {
                color: 'var(--color-accent)',
                borderColor: 'var(--color-accent)',
              } : undefined}
            >
              {item}
            </Link>
          ))}
        </div>
      )}

      {filteredFindings.length > 0 ? (
        <div className={styles.storyList}>
          {filteredFindings.map((finding) => (
            <article key={finding.slug} className={styles.storyItem}>
              <StoryMeta finding={finding} showReadTime={showReadTime} />

              <Link to={`/findings/${finding.slug}`} className={styles.storyTitleLink}>
                <h2 className={styles.storyTitle}>{finding.title}</h2>
              </Link>

              {finding.excerpt && (
                <p className={styles.storyExcerpt}>{finding.excerpt}</p>
              )}

              <div className={styles.storyFooter}>
                {finding.tags?.length > 0 && (
                  <div className={styles.tags}>
                    {finding.tags.map((tag) => (
                      <span key={tag} className={styles.tag}>{tag}</span>
                    ))}
                  </div>
                )}
                <Link to={`/findings/${finding.slug}`} className={styles.readMoreLink}>
                  Read more
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className={styles.noStories}>
          {niche
            ? `No findings found in "${niche}".`
            : 'No findings yet. Check back soon.'}
        </p>
      )}
    </div>
  );
};

export default FindingsPage;
