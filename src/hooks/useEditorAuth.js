import { useCallback, useEffect, useState } from 'react';
import { clearWriteSection } from '../pages/EditorPage/editorSections';
import { siteConfig } from '../config/siteConfig';

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export function useEditorAuth() {
  const [auth, setAuth] = useState('checking');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await readJson(response);
        if (cancelled) return;
        if (response.status === 503) setAuth('unconfigured');
        else if (response.ok && data.authenticated === true) setAuth('signed-in');
        else setAuth('signed-out');
      })
      .catch(() => {
        if (!cancelled) setAuth('error');
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const signOut = useCallback(async () => {
    clearWriteSection(siteConfig.writing.defaultSection);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      setAuth('signed-out');
    }
    setAuth('signed-out');
    setReloadKey((key) => key + 1);
  }, []);

  const markSignedOut = useCallback(() => setAuth('signed-out'), []);
  const markUnconfigured = useCallback(() => setAuth('unconfigured'), []);

  return { auth, signOut, markSignedOut, markUnconfigured };
}
