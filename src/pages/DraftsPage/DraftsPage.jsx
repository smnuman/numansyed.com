import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authMessage } from '../EditorPage/EditorPage';
import EditorAuthGate, { SignOutButton } from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';
import styles from './DraftsPage.module.css';

const DraftsList = ({ signOut, markSignedOut, markUnconfigured }) => {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Drafts | Numan Syed';
    let cancelled = false;
    fetch('/api/posts?drafts=1', { credentials: 'same-origin' })
      .then(async (response) => {
        let data = {};
        try {
          data = await response.json();
        } catch {
          data = {};
        }
        if (cancelled) return;
        if (!response.ok) {
          if (response.status === 401) markSignedOut();
          if (response.status === 503) markUnconfigured();
          setError(authMessage(response.status) || data.error || 'Could not load drafts.');
          return;
        }
        setDrafts(Array.isArray(data.drafts) ? data.drafts : []);
      })
      .catch(() => {
        if (!cancelled) setError('Could not reach the editor API.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={styles.draftsPage}>
      <div className={styles.container}>
        <div className={styles.topBar}>
          <h1 className={styles.heading}>Drafts</h1>
          <div className={styles.topActions}>
            <SignOutButton onSignOut={signOut} />
            <Link to="/write" className={styles.newButton}>New post</Link>
          </div>
        </div>

        {loading && <p className={styles.muted}>Loading drafts...</p>}
        {!loading && error && <p className={styles.error} role="status">{error}</p>}
        {!loading && !error && drafts.length === 0 && (
          <p className={styles.muted}>No drafts yet. Start one with New post and choose Save Draft.</p>
        )}

        {!loading && !error && drafts.length > 0 && (
          <ul className={styles.list}>
            {drafts.map((draft) => (
              <li key={draft.path} className={styles.item}>
                <div className={styles.itemBody}>
                  <div className={styles.itemHeading}>
                    <Link to={'/edit/' + draft.slug} className={styles.itemTitle}>{draft.title || draft.slug}</Link>
                    <span className={draft.kind === 'edit' ? styles.badgeEdit : styles.badge}>
                      {draft.kind === 'edit' ? 'Draft edit' : 'Draft'}
                    </span>
                  </div>
                  <p className={styles.itemMeta}>
                    {draft.displayDate || draft.date}
                    {draft.kind === 'edit' && ' · Live post unchanged'}
                  </p>
                  {draft.excerpt && <p className={styles.itemExcerpt}>{draft.excerpt}</p>}
                  {draft.tags && draft.tags.length > 0 && (
                    <div className={styles.tags}>
                      {draft.tags.map((tag) => (
                        <span key={tag} className={styles.tag}>{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
                <Link to={'/edit/' + draft.slug} className={styles.editButton}>Edit</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const DraftsPage = () => {
  const { auth, signOut, markSignedOut, markUnconfigured } = useEditorAuth();

  useEffect(() => {
    if (auth !== 'signed-in') document.title = 'Drafts | Numan Syed';
  }, [auth]);

  if (auth !== 'signed-in') {
    return <EditorAuthGate auth={auth} title="Drafts" />;
  }
  return <DraftsList signOut={signOut} markSignedOut={markSignedOut} markUnconfigured={markUnconfigured} />;
};

export default DraftsPage;
