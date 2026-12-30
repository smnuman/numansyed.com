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
  const restoreFocus = useRef(true);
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
    restoreFocus.current = true;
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
    restoreFocus,
    cancel: () => (frozen.current && current !== baseline.current ? setConfirming(true) : leave()),
    // A failed save that already moved focus to a field passes false, so closing the dialog leaves focus there.
    keepEditing: (returnFocus = true) => {
      restoreFocus.current = returnFocus !== false;
      setConfirming(false);
    },
    discard: leave,
  };
}

// Discard is the filled main button, but Keep editing holds the first focus and Esc, so a stray Enter or Esc never discards.
// Save draft & leave runs the same save as Save Draft.
export const CancelDialog = ({ onKeep, onDiscard, onSave, canSave, saving, restoreFocus }) => {
  const keepRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    keepRef.current?.focus();
    return () => {
      if (restoreFocus?.current !== false) opener?.focus?.();
    };
  }, []);

  const keep = () => {
    if (!saving) onKeep();
  };

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      keep();
      return;
    }
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const buttons = [...event.currentTarget.querySelectorAll('button:not(:disabled)')];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement);
    const step = event.shiftKey ? -1 : 1;
    buttons[(at + step + buttons.length) % buttons.length].focus();
  };

  return (
    <div className={styles.dialogBackdrop} onMouseDown={(event) => event.target === event.currentTarget && keep()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="cancel-dialog-title" aria-describedby="cancel-dialog-text" aria-busy={saving ? 'true' : undefined} className={styles.dialog} onKeyDown={onKeyDown} data-cancel-dialog>
        <p id="cancel-dialog-title" className={styles.dialogTitle}>Leave with unsaved changes?</p>
        <p id="cancel-dialog-text" className={styles.dialogText}>Save them as a draft before you go, or discard them.</p>
        <div className={styles.dialogActions}>
          <button type="button" ref={keepRef} className={styles.dialogKeep} onClick={keep} disabled={saving} data-cancel-keep>Keep editing</button>
          <button type="button" className={styles.draftButton} onClick={onSave} disabled={saving || !canSave} data-cancel-save>
            {saving ? 'Saving...' : 'Save draft & leave'}
          </button>
          <button type="button" className={styles.dialogDiscard} onClick={onDiscard} disabled={saving} data-cancel-discard>Discard</button>
        </div>
      </div>
    </div>
  );
};
