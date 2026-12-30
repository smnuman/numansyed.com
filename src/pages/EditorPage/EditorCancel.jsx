import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './EditorPage.module.css';
import { clearPreview } from '../PreviewPage/previewEntry';

const EDIT_EVENTS = ['keydown', 'pointerdown', 'paste', 'drop'];

// True when the previous history entry was opened inside the site in this tab.
function cameFromSite() {
  const idx = window.history.state?.idx;
  return typeof idx === 'number' && idx > 0;
}

// Tracks unsaved changes and leaves the editor without saving anything.
// The baseline follows the form until the first edit inside it, so the writing box tidying the loaded text does not count as a change.
export function useCancelEditor({ form, ready, resetKey, fallbackPath, previewKey }) {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const baseline = useRef('');
  const frozen = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const current = JSON.stringify(form);

  useEffect(() => {
    frozen.current = false;
  }, [resetKey, ready]);

  useEffect(() => {
    if (!frozen.current) baseline.current = current;
  }, [current]);

  useEffect(() => {
    const node = formRef.current;
    if (!node || !ready) return undefined;
    const freeze = () => {
      frozen.current = true;
    };
    EDIT_EVENTS.forEach((name) => node.addEventListener(name, freeze, true));
    return () => EDIT_EVENTS.forEach((name) => node.removeEventListener(name, freeze, true));
  }, [ready]);

  const leave = () => {
    setConfirming(false);
    clearPreview(previewKey);
    if (cameFromSite()) navigate(-1);
    else navigate(fallbackPath, { replace: true });
  };

  return {
    formRef,
    confirming,
    dirty: frozen.current && current !== baseline.current,
    markClean: (saved) => {
      baseline.current = JSON.stringify(saved);
    },
    cancel: () => (frozen.current && current !== baseline.current ? setConfirming(true) : leave()),
    keepEditing: () => setConfirming(false),
    discard: leave,
  };
}

export const CancelDialog = ({ onKeep, onDiscard }) => {
  const keepRef = useRef(null);
  const discardRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    keepRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onKeep();
      return;
    }
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const next = document.activeElement === keepRef.current ? discardRef.current : keepRef.current;
    next?.focus();
  };

  return (
    <div className={styles.dialogBackdrop} onMouseDown={(event) => event.target === event.currentTarget && onKeep()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="cancel-dialog-title" className={styles.dialog} onKeyDown={onKeyDown} data-cancel-dialog>
        <p id="cancel-dialog-title" className={styles.dialogTitle}>Discard unsaved changes?</p>
        <div className={styles.dialogActions}>
          <button type="button" ref={discardRef} className={styles.dialogDiscard} onClick={onDiscard} data-cancel-discard>Discard</button>
          <button type="button" ref={keepRef} className={styles.draftButton} onClick={onKeep} data-cancel-keep>Keep editing</button>
        </div>
      </div>
    </div>
  );
};
