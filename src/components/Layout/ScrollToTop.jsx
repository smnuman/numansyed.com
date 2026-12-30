import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const MAX_FRAMES = 30;

const slugify = (text) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');

// Post headings carry no id, so a hash can also name a heading by its text, GitHub style.
function hashTarget(hash) {
  let name = hash.slice(1);
  try {
    name = decodeURIComponent(name);
  } catch {
    return null;
  }
  if (!name) return null;
  const byId = document.getElementById(name);
  if (byId) return byId;
  const wanted = slugify(name);
  return [...document.querySelectorAll('main h1, main h2, main h3, main h4')].find((h) => slugify(h.textContent) === wanted) || null;
}

// New pages open at the top, or at the #hash target. Back, Forward and reload keep the browser's own scroll restore,
// except that a #hash on the first load or on the same page still looks for its target once the page has rendered.
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const lastPath = useRef(null);

  useEffect(() => {
    const before = lastPath.current;
    lastPath.current = pathname;
    if (navigationType === 'POP' && !(hash && (before === null || before === pathname))) return undefined;
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    let frame = 0;
    let id = 0;
    const seek = () => {
      const target = hashTarget(hash);
      if (target) target.scrollIntoView();
      else if (frame++ < MAX_FRAMES) id = requestAnimationFrame(seek);
      else window.scrollTo(0, 0);
    };
    seek();
    return () => cancelAnimationFrame(id);
  }, [pathname, hash, navigationType]);

  return null;
};

export default ScrollToTop;
