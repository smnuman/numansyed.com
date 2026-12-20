import React from 'react';
import { useLocation } from 'react-router-dom';
import styles from './EditorAuth.module.css';

export const SignOutButton = ({ onSignOut }) => (
  <button type="button" className={styles.signOutButton} onClick={onSignOut}>
    Sign out
  </button>
);

const EditorAuthGate = ({ auth, title }) => {
  const location = useLocation();
  const returnTo = location.pathname + location.search;

  return (
    <div className={styles.gatePage}>
      <div className={styles.gate}>
        <h1 className={styles.heading}>{title}</h1>
        {auth === 'checking' && <p className={styles.text}>Checking sign-in...</p>}
        {auth === 'unconfigured' && (
          <p className={styles.text} role="status">
            Editor is not configured yet. The GitHub sign-in settings and the GitHub token need to be added on Cloudflare Pages.
          </p>
        )}
        {auth === 'error' && (
          <p className={styles.text} role="status">Could not reach the editor sign-in. Try again in a moment.</p>
        )}
        {auth === 'signed-out' && (
          <>
            <p className={styles.text}>Sign in with the smnuman GitHub account to write and edit posts.</p>
            <a className={styles.signInButton} href={'/api/auth/login?returnTo=' + encodeURIComponent(returnTo)}>
              Sign in with GitHub
            </a>
          </>
        )}
      </div>
    </div>
  );
};

export default EditorAuthGate;
