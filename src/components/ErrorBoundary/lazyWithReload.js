import { lazy } from 'react';

const RELOAD_KEY = 'ns_stale_chunk_reload';
const CHUNK_ERROR_RE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Expected a JavaScript.*module script/i;

export function isChunkLoadError(error) {
  return CHUNK_ERROR_RE.test(String(error?.message || error || ''));
}

export function reloadOnce(win = window) {
  const here = win.location.pathname + win.location.search;
  try {
    if (win.sessionStorage.getItem(RELOAD_KEY) === here) return false;
    win.sessionStorage.setItem(RELOAD_KEY, here);
  } catch {
    return false;
  }
  win.location.reload();
  return true;
}

function clearReloadMark(win = window) {
  try {
    win.sessionStorage.removeItem(RELOAD_KEY);
  } catch {
    return;
  }
}

export function loadWithReload(factory, win = window) {
  return factory().then(
    (module) => {
      clearReloadMark(win);
      return module;
    },
    (error) => {
      if (isChunkLoadError(error) && reloadOnce(win)) return new Promise(() => {});
      throw error;
    },
  );
}

export function lazyWithReload(factory) {
  return lazy(() => loadWithReload(factory));
}
