import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { tilEntries, tilTopics } from '../../data/tilEntries';
import TilEntry from './TilEntry';
import styles from './TILPage.module.css';

const TILPage = () => {
  const [searchParams] = useSearchParams();
  const topic = searchParams.get('topic');
  
  const filteredEntries = topic
    ? tilEntries.filter(entry => entry.tags.includes(topic))
    : tilEntries;

  return (
    <div className={styles.tilPage}>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Today I Learned</h1>
        <p className={styles.pageSubtitle}>Bite-sized things I pick up every day.</p>
        
        <div className={styles.topicFilter}>
          {tilTopics.map((t) => (
            <Link 
              key={t} 
              to={`/til?topic=${encodeURIComponent(t)}`} 
              className={`${styles.topicLink} ${topic === t ? styles.topicLinkActive : ''}`}
            >
              {t}
            </Link>
          ))}
          {topic && (
            <Link to="/til" className={styles.clearFilter}>
              View all
            </Link>
          )}
        </div>
      </header>

      <div className={styles.entryList}>
        {filteredEntries.length > 0 ? (
          filteredEntries.map((entry) => (
            <TilEntry key={entry.id} entry={entry} />
          ))
        ) : (
          <p className={styles.noEntries}>
            {topic ? `No entries found for "${topic}".` : 'No entries yet.'}
          </p>
        )}
      </div>
    </div>
  );
};

export default TILPage;
