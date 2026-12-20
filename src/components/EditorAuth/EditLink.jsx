import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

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
    <Link to={'/edit/' + section + '/' + slug} className={className}>
      Edit
    </Link>
  );
};

export default EditLink;
