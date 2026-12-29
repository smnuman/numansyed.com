import React from 'react';
import { sourceDateText, sourceLabel, sourceType } from '../../data/findingSources';
import { useSiteConfig } from '../../config/siteConfig';
import styles from './FindingSources.module.css';

const FindingSources = ({ sources }) => {
  const { findings } = useSiteConfig();
  if (!sources?.length) return null;
  return (
    <div className={styles.sourcesSection}>
      <h2 className={styles.sourcesTitle}>Sources</h2>
      <ul className={styles.sourcesList}>
        {sources.map((source, index) => {
          const label = sourceLabel(source);
          const type = sourceType(source.type, findings.defaultSourceType);
          const date = sourceDateText(source.date, source.zone, findings.sourceDate);
          return (
            <li key={label + '-' + index} className={styles.sourceItem}>
              {findings.showSourceType && <abbr className={styles.typeTag} title={type.label} aria-label={type.label}>{type.short}</abbr>}
              <span className={styles.sourceMain}>
                {source.url ? (
                  <a href={source.url} className={styles.sourceLink} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                ) : (
                  <span className={styles.sourceText}>{label}</span>
                )}
              </span>
              {date && <time className={styles.sourceDate} dateTime={source.date}>{date}</time>}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default FindingSources;
