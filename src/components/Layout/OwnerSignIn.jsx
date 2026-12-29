import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { isOwnerDevice, signInHref } from './ownerDevice';
import styles from './Header.module.css';

const KeyIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="7.5" cy="15.5" r="4.5" />
    <path d="M10.7 12.3 21 2" />
    <path d="m16 7 3 3" />
    <path d="m19 4 2 2" />
  </svg>
);

const PersonIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

const OwnerSignIn = ({ signedIn, variant, onNavigate }) => {
  const { pathname } = useLocation();
  const [ownerDevice, setOwnerDevice] = useState(() => isOwnerDevice());
  useEffect(() => {
    setOwnerDevice(isOwnerDevice());
  }, [pathname]);

  const menu = variant === 'menu';
  const className = menu ? styles.navLink + ' ' + styles.ownerMenuItem : styles.ownerIcon;
  const marker = menu ? 'data-owner-menu' : 'data-owner-signin';
  if (signedIn) {
    return (
      <Link to="/admin" className={className} {...{ [marker]: 'signed-in' }} onClick={onNavigate} title="Signed in as smnuman (owner guide)" aria-label={menu ? undefined : 'Signed in as smnuman, open the owner guide'}>
        <span className={styles.ownerGlyph}>
          <PersonIcon />
          <span className={styles.ownerDot} aria-hidden="true" />
        </span>
        {menu && <span>Admin</span>}
      </Link>
    );
  }
  if (!ownerDevice) return null;
  return (
    <a href={signInHref(pathname)} className={className} {...{ [marker]: 'signed-out' }} title="Sign in with GitHub" aria-label={menu ? undefined : 'Sign in with GitHub'}>
      <KeyIcon />
      {menu && <span>Sign in</span>}
    </a>
  );
};

export default OwnerSignIn;
