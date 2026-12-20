import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const PRIVATE_PATH_RE = /^\/(admin|write|drafts|edit)(\/|$)/i;

export function isPrivatePath(pathname) {
  return PRIVATE_PATH_RE.test(pathname);
}

export function useNoIndexPrivatePages() {
  const { pathname } = useLocation();
  const isPrivate = isPrivatePath(pathname);

  useEffect(() => {
    if (!isPrivate) return undefined;
    let meta = document.head.querySelector('meta[name="robots"]');
    const created = !meta;
    const previous = meta ? meta.getAttribute('content') : null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow');
    return () => {
      if (created) meta.remove();
      else meta.setAttribute('content', previous || '');
    };
  }, [isPrivate]);
}
