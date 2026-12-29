import React, { useEffect, useRef } from 'react';
import { useSiteConfig } from '../../config/siteConfig';
import { commentsOn } from '../../config/siteConfigSchema';
import styles from './GiscusComments.module.css';

const env = import.meta.env;
const REPO = env.VITE_GISCUS_REPO || 'smnuman/numansyed.com';
const REPO_ID = env.VITE_GISCUS_REPO_ID || '';
const CATEGORY = env.VITE_GISCUS_CATEGORY || 'General';
const CATEGORY_ID = env.VITE_GISCUS_CATEGORY_ID || '';
const configured = Boolean(REPO_ID && CATEGORY_ID);

function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

const GiscusComments = ({ slug, section }) => {
  const containerRef = useRef(null);
  const config = useSiteConfig();
  const enabled = configured && (!section || commentsOn(config, section));

  useEffect(() => {
    const container = containerRef.current;
    if (!enabled || !container) return undefined;

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    const attributes = {
      'data-repo': REPO,
      'data-repo-id': REPO_ID,
      'data-category': CATEGORY,
      'data-category-id': CATEGORY_ID,
      'data-mapping': 'specific',
      'data-term': slug,
      'data-strict': '1',
      'data-reactions-enabled': '1',
      'data-emit-metadata': '0',
      'data-input-position': 'bottom',
      'data-theme': currentTheme(),
      'data-lang': 'en',
      'data-loading': 'lazy',
    };
    for (const [name, value] of Object.entries(attributes)) {
      script.setAttribute(name, value);
    }
    container.appendChild(script);

    const syncTheme = () => {
      const frame = container.querySelector('iframe.giscus-frame');
      frame?.contentWindow?.postMessage(
        { giscus: { setConfig: { theme: currentTheme() } } },
        'https://giscus.app',
      );
    };
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      observer.disconnect();
      container.replaceChildren();
    };
  }, [slug, enabled]);

  if (!enabled) return null;

  return (
    <section className={styles.comments} aria-label="Comments">
      <h2 className={styles.heading}>Comments</h2>
      <div ref={containerRef} />
    </section>
  );
};

export default GiscusComments;
