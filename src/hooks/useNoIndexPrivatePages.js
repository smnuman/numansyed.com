import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const PRIVATE_PATH_RE = /^\/(admin|profile|write|drafts|edit|signin|preview)(\/|$)/i;

export function isPrivatePath(pathname) {
  return PRIVATE_PATH_RE.test(pathname);
}

export function useRobotsNoIndex(active) {
  useEffect(() => {
    if (!active) return undefined;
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
  }, [active]);
}

export function useNoIndexPrivatePages() {
  const { pathname } = useLocation();
  useRobotsNoIndex(isPrivatePath(pathname));
}
