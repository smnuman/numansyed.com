import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { getStoryBySlug, formatStoryDate } from '../../data/stories';
import styles from './StoryPage.module.css';
import NotFoundPage from '../NotFoundPage/NotFoundPage';

const StoryPage = () => {
  const { slug } = useParams();
  const story = getStoryBySlug(slug);

  if (!story) {
    return <NotFoundPage />;
  }

  return (
    <div className={styles.storyPage}>
      <article className={styles.storyContent}>
        <header className={styles.storyHeader}>
          <Link
            to={`/stories?niche=${encodeURIComponent(story.niche)}`}
            className={styles.nicheBadge}
          >
            {story.niche}
          </Link>
          <h1 className={styles.storyTitle}>{story.title}</h1>
          <div className={styles.metaLine}>
            <span>{formatStoryDate(story.date)}</span>
          </div>
        </header>

        <div
          className={styles.storyBody}
          dangerouslySetInnerHTML={{ __html: story.html }}
        />

        <footer className={styles.storyFooter}>
          {story.tags?.length > 0 && (
            <div className={styles.tagsSection}>
              {story.tags.map((tag) => (
                <span key={tag} className={styles.tag}>{tag}</span>
              ))}
            </div>
          )}

          {story.sources?.length > 0 && (
            <div className={styles.sourcesSection}>
              <h2 className={styles.sourcesTitle}>Sources</h2>
              <ul className={styles.sourcesList}>
                {story.sources.map((source, index) => {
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

          <Link to="/stories" className={styles.backLink}>
            &larr; Back to Stories
          </Link>
        </footer>
      </article>
    </div>
  );
};

export default StoryPage;
