import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './EditorAuth.module.css';

let cached = null;
let pending = null;

function checkSignedIn() {
  if (cached !== null) return Promise.resolve(cached);
  if (!pending) {
    pending = fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((response) => (response.ok ? response.json() : {}))
      .then((data) => {
        cached = data && data.authenticated === true;
        return cached;
      })
      .catch(() => {
        cached = false;
        return false;
      });
  }
  return pending;
}

export function useEditorSignedIn() {
  const [signedIn, setSignedIn] = useState(cached === true);
  useEffect(() => {
    let active = true;
    checkSignedIn().then((value) => {
      if (active) setSignedIn(value);
    });
    return () => {
      active = false;
    };
  }, []);
  return signedIn;
}

const EditLink = ({ section, slug, className }) => {
  const signedIn = useEditorSignedIn();
  if (!signedIn || !slug) return null;
  return (
    <Link
      to={'/edit/' + section + '/' + slug}
      className={className ? styles.editIcon + ' ' + className : styles.editIcon}
      title="Edit"
      aria-label="Edit"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    </Link>
  );
};

export default EditLink;
