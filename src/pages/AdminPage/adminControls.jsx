import React, { useId, useLayoutEffect, useRef } from 'react';
import styles from './AdminPanel.module.css';

export const Card = ({ title, hint, children }) => (
  <section className={styles.card}>
    <h2 className={styles.cardTitle}>{title}</h2>
    {hint && <p className={styles.cardHint}>{hint}</p>}
    <div className={styles.rows}>{children}</div>
  </section>
);

export const Toggle = ({ label, checked, onChange, hint, name }) => (
  <label className={styles.row}>
    <span className={styles.rowText}>
      <span className={styles.label}>{label}</span>
      {hint && <span className={styles.hint}>{hint}</span>}
    </span>
    <input type="checkbox" role="switch" className={styles.switch} checked={checked} onChange={(e) => onChange(e.target.checked)} data-setting={name} />
  </label>
);

export const SelectField = ({ label, value, options, onChange, hint, name }) => {
  const id = useId();
  return (
    <div className={styles.row}>
      <span className={styles.rowText}>
        <label className={styles.label} htmlFor={id}>{label}</label>
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      <select id={id} className={styles.select} value={value} onChange={(e) => onChange(e.target.value)} data-setting={name}>
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </div>
  );
};

// Grow a textarea with its text so nothing hides behind a scrollbar.
const useAutoGrow = (value, enabled) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    el.style.height = 'auto';
    const border = el.offsetHeight - el.clientHeight;
    el.style.height = el.scrollHeight + border + 'px';
  }, [value, enabled]);
  return ref;
};

export const TextField = ({ label, value, onChange, hint, name, multiline, placeholder }) => {
  const id = useId();
  const ref = useAutoGrow(value, multiline);
  const Input = multiline ? 'textarea' : 'input';
  return (
    <div className={styles.fieldRow}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <Input ref={ref} id={id} className={multiline ? styles.textarea : styles.input} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} data-setting={name} rows={multiline ? 4 : undefined} />
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
};

export const ComingLater = ({ children }) => (
  <p className={styles.comingLater}><span className={styles.laterTag}>Coming later</span>{children}</p>
);
