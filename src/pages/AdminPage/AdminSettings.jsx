import React, { useEffect, useState } from 'react';
import { siteConfig } from '../../config/siteConfig';
import { normalizeSiteConfig, validateSiteConfig } from '../../config/siteConfigSchema';
import { DisplayCard, FindingsCard, LaterCard, SectionsCard, SiteInfoCard, WritingCard } from './settingsCards';
import styles from './AdminPanel.module.css';

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export function setIn(config, path, value) {
  const next = structuredClone(config);
  let node = next;
  for (const key of path.slice(0, -1)) node = node[key];
  node[path[path.length - 1]] = value;
  return next;
}

const SaveBar = ({ dirty, status, onSave }) => (
  <div className={styles.saveBar}>
    <button type="button" className={styles.saveButton} onClick={onSave} disabled={!dirty || status.kind === 'saving'} data-save-settings="">
      {status.kind === 'saving' ? 'Saving...' : 'Save settings'}
    </button>
    <span className={status.kind === 'error' ? styles.statusError : styles.statusText} role="status" data-save-status={status.kind}>
      {status.text}
      {status.commitUrl && <> <a href={status.commitUrl} target="_blank" rel="noreferrer">View commit</a></>}
    </span>
    <span className={styles.saveNote}>Changes go live after the next deploy, about a minute after saving.</span>
  </div>
);

const CARDS = {
  writing: WritingCard,
  sections: SectionsCard,
  display: DisplayCard,
  findings: FindingsCard,
  site: SiteInfoCard,
  later: LaterCard,
};

const AdminSettings = ({ part = 'writing', card, markSignedOut }) => {
  const [config, setConfig] = useState(null);
  const [savedJson, setSavedJson] = useState('');
  const [sha, setSha] = useState('');
  const [status, setStatus] = useState({ kind: 'idle', text: '' });

  useEffect(() => {
    let cancelled = false;
    const use = (next, nextSha, notice) => {
      if (cancelled) return;
      setConfig(next);
      setSavedJson(JSON.stringify(next));
      setSha(nextSha);
      if (notice) setStatus({ kind: 'error', text: notice });
    };
    fetch('/api/site-config', { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await readJson(response);
        if (response.status === 401) markSignedOut();
        if (!response.ok) throw new Error(data.error || 'Could not load settings');
        use(normalizeSiteConfig(data.config), data.sha || '');
      })
      .catch(() => use(siteConfig, '', 'Could not load the saved settings from GitHub. Showing the settings of the current deploy.'));
    return () => {
      cancelled = true;
    };
  }, [markSignedOut]);

  if (!config) return <p className={styles.muted}>Loading settings...</p>;

  const set = (path, value) => {
    setConfig((current) => setIn(current, path, value));
    setStatus((current) => (current.kind === 'saving' ? current : { kind: 'idle', text: '' }));
  };
  const dirty = JSON.stringify(config) !== savedJson;

  const save = async () => {
    const errors = validateSiteConfig(config);
    if (errors.length) {
      setStatus({ kind: 'error', text: errors.join('. ') + '.' });
      return;
    }
    setStatus({ kind: 'saving', text: '' });
    try {
      const response = await fetch('/api/site-config', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config, sha }),
      });
      const data = await readJson(response);
      if (response.status === 401) markSignedOut();
      if (!response.ok) {
        setStatus({ kind: 'error', text: data.error || 'Saving failed.' });
        return;
      }
      const saved = normalizeSiteConfig(data.config);
      setConfig(saved);
      setSavedJson(JSON.stringify(saved));
      setSha(data.sha || '');
      setStatus({ kind: 'saved', text: 'Saved to GitHub.', commitUrl: data.commitUrl || '' });
    } catch {
      setStatus({ kind: 'error', text: 'Could not reach the settings API. Nothing was saved.' });
    }
  };

  const Selected = card || CARDS[part] || WritingCard;
  return (
    <div className={styles.settings} data-settings-part={part}>
      <Selected config={config} set={set} />
      {part !== 'later' && <SaveBar dirty={dirty} status={status} onSave={save} />}
    </div>
  );
};

export default AdminSettings;
