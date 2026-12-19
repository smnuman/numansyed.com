import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { stories, storyNiches, formatStoryDate } from '../../data/stories';
import styles from './StoriesPage.module.css';

const StoriesPage = () => {
  const [searchParams] = useSearchParams();
  const niche = searchParams.get('niche');

  const filteredStories = niche
    ? stories.filter((story) => story.niche === niche)
    : stories;

  return (
    <div className={styles.storiesPage}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>
          {niche ? `${niche} Stories` : 'Stories'}
        </h1>
        <p className={styles.pageSubtitle}>
          Newsletter digests, written as short stories worth keeping.
        </p>
        {niche && (
          <Link to="/stories" className={styles.clearFilter}>
            View all stories
          </Link>
        )}
      </header>

      {storyNiches.length > 0 && (
        <div className={styles.nicheFilters}>
          <Link
            to="/stories"
            className={styles.nicheLink}
            style={!niche ? {
              color: 'var(--color-accent)',
              borderColor: 'var(--color-accent)',
            } : undefined}
          >
            All
          </Link>
          {storyNiches.map((item) => (
            <Link
              key={item}
              to={`/stories?niche=${encodeURIComponent(item)}`}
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

      {filteredStories.length > 0 ? (
        <div className={styles.storyList}>
          {filteredStories.map((story) => (
            <article key={story.slug} className={styles.storyItem}>
              <div className={styles.storyMeta}>
                <span className={styles.storyDate}>{formatStoryDate(story.date)}</span>
                <span className={styles.metaDot}>·</span>
                <Link
                  to={`/stories?niche=${encodeURIComponent(story.niche)}`}
                  className={styles.storyNiche}
                >
                  {story.niche}
                </Link>
              </div>

              <Link to={`/stories/${story.slug}`} className={styles.storyTitleLink}>
                <h2 className={styles.storyTitle}>{story.title}</h2>
              </Link>

              {story.excerpt && (
                <p className={styles.storyExcerpt}>{story.excerpt}</p>
              )}

              <div className={styles.storyFooter}>
                {story.tags?.length > 0 && (
                  <div className={styles.tags}>
                    {story.tags.map((tag) => (
                      <span key={tag} className={styles.tag}>{tag}</span>
                    ))}
                  </div>
                )}
                <Link to={`/stories/${story.slug}`} className={styles.readMoreLink}>
                  Read more
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className={styles.noStories}>
          {niche
            ? `No stories found in "${niche}".`
            : 'No stories yet. Check back soon.'}
        </p>
      )}
    </div>
  );
};

export default StoriesPage;
