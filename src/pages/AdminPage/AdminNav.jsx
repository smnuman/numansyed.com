import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminHref } from './adminRoutes';
import styles from './AdminNav.module.css';

const PartLinks = ({ entry, part }) => (
  <ul className={styles.nested} data-admin-parts={entry.id}>
    {entry.parts.map((item) => (
      <li key={item.id}>
        <Link
          to={adminHref(entry.id, item.id)}
          className={item.id === part ? styles.partActive : styles.part}
          aria-current={item.id === part ? 'page' : undefined}
          data-admin-part={entry.id + '/' + item.id}
        >
          {item.label}
        </Link>
      </li>
    ))}
  </ul>
);

export const PhoneNav = ({ nav, tab, part }) => {
  const navigate = useNavigate();
  const go = (value) => {
    const [nextTab, nextPart] = value.split('/');
    navigate(adminHref(nextTab, nextPart));
  };
  return (
    <label className={styles.phone}>
      <span className={styles.phoneLabel}>Admin section</span>
      <select className={styles.phoneSelect} value={tab + '/' + part} onChange={(e) => go(e.target.value)} data-admin-select="">
        {nav.map((entry) => (
          <optgroup key={entry.id} label={entry.label}>
            {entry.parts.map((item) => <option key={item.id} value={entry.id + '/' + item.id}>{item.label}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );
};

const AdminNav = ({ nav, tab, part }) => (
  <>
    <nav className={styles.sidebar} aria-label="Admin sections">
      <ul className={styles.tabs}>
        {nav.map((entry) => (
          <li key={entry.id}>
            <Link
              to={adminHref(entry.id)}
              className={entry.id === tab ? styles.tabActive : styles.tab}
              aria-current={entry.id === tab ? 'true' : undefined}
              data-admin-tab={entry.id}
            >
              {entry.label}
            </Link>
            {entry.id === tab && <PartLinks entry={entry} part={part} />}
          </li>
        ))}
      </ul>
    </nav>
    <PhoneNav nav={nav} tab={tab} part={part} />
  </>
);

export default AdminNav;
