import React, { Children, useEffect, useRef, useState } from 'react';
import { sectionLabel, VISIBILITY_OPTIONS } from './editorSections';
import styles from './EditorPage.module.css';

const STORAGE_KEYS = { write: 'ns_meta_open_write', edit: 'ns_meta_open_edit' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function readOpen(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    if (value === '1') return true;
    if (value === '0') return false;
  } catch {
    return fallback;
  }
  return fallback;
}

export function useMetaFold(editing) {
  const key = editing ? STORAGE_KEYS.edit : STORAGE_KEYS.write;
  const [open, setOpen] = useState(() => readOpen(key, !editing));
  const [target, setTarget] = useState(null);

  useEffect(() => {
    if (!target) return;
    document.getElementById(target.id)?.focus();
  }, [target]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      window.localStorage.setItem(key, next ? '1' : '0');
    } catch {
      /* storage unavailable: keep the in-page state only */
    }
  };
  const reveal = (id) => {
    setOpen(true);
    setTarget({ id });
  };
  return { open, toggle, reveal };
}

export const MetaFold = ({ id, open, children }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    if (open) ref.current.removeAttribute('inert');
    else ref.current.setAttribute('inert', '');
  }, [open]);
  if (Children.toArray(children).length === 0) return null;
  return (
    <div id={id} ref={ref} className={styles.fold} data-open={open ? 'true' : 'false'} aria-hidden={open ? undefined : 'true'}>
      <div className={styles.foldInner}>{children}</div>
    </div>
  );
};

function shortDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || 'No date';
  const [year, month, day] = iso.split('-').map(Number);
  return day + ' ' + MONTHS[month - 1] + ' ' + year;
}

export function metaSummaryText(form) {
  const visibility = VISIBILITY_OPTIONS.find((option) => option.id === form.visibility)?.label || form.visibility;
  const parts = [sectionLabel(form.section), visibility, shortDate(form.date)];
  if (form.section !== 'reviews') {
    const count = String(form.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean).length;
    parts.push(count + (count === 1 ? ' tag' : ' tags'));
  }
  return parts.join(' · ');
}

export const MetaSummary = ({ form, onOpen }) => (
  <button type="button" className={styles.metaSummary} onClick={onOpen} aria-controls="meta-header meta-top meta-bottom" aria-expanded="false" data-meta-summary>
    {metaSummaryText(form)}
  </button>
);
