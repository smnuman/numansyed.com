import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSiteConfig } from '../../config/siteConfig';
import { shownSections } from '../../config/siteConfigSchema';
import { WRITE_SECTION_EVENT, clearWriteSection, readWriteSection, rememberWriteSection, sectionLabel, writeMenuSections } from '../../pages/EditorPage/editorSections';
import { isOwnerDevice, signInHref } from './ownerDevice';
import { useDropdownMenu } from './useDropdownMenu';
import styles from './AvatarMenu.module.css';

export const AvatarFace = ({ photo, initial, signedIn }) => (
  <span className={styles.avatarWrap} data-avatar-state={signedIn ? 'signed-in' : 'plain'}>
    <span className={styles.avatar}>
      {photo ? <img className={styles.avatarPhoto} src={photo} alt="" /> : <span className={styles.avatarInitial}>{initial}</span>}
    </span>
    {signedIn && <span className={styles.statusDot} data-status-dot="" aria-hidden="true" />}
    {signedIn && <span className={styles.srOnly}>Signed in</span>}
  </span>
);

function useWriteSection(fallback) {
  const [current, setCurrent] = useState(() => readWriteSection(fallback));
  useEffect(() => {
    const sync = () => setCurrent(readWriteSection(fallback));
    sync();
    window.addEventListener(WRITE_SECTION_EVENT, sync);
    return () => window.removeEventListener(WRITE_SECTION_EVENT, sync);
  }, [fallback]);
  return current;
}

async function signOutAndReload(pathname, fallback) {
  clearWriteSection(fallback);
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => null);
  window.location.assign(pathname);
}

const SignedInItems = ({ config, pathname, done }) => {
  const fallback = config.writing.defaultSection;
  const current = useWriteSection(fallback);
  const sections = writeMenuSections(shownSections(config));
  const pick = (id) => () => {
    rememberWriteSection(id);
    done();
  };
  return (
    <>
      <div className={styles.menuNote} role="presentation">Signed in as smnuman</div>
      <Link role="menuitem" className={styles.item} to={'/write?section=' + current} onClick={done} data-menu-item="write">
        <span>New post</span>
        <span className={styles.itemHint}>{sectionLabel(current)}</span>
      </Link>
      <div role="group" aria-label="Write in section" className={styles.group}>
        {sections.map((section) => (
          <Link key={section.id} role="menuitemradio" aria-checked={section.id === current} className={styles.subItem} to={section.to} onClick={pick(section.id)}>
            <span>{section.label}</span>
            <span className={styles.check} aria-hidden="true">{section.id === current ? '\u2713' : ''}</span>
          </Link>
        ))}
      </div>
      <div role="separator" className={styles.separator} />
      <Link role="menuitem" className={styles.item} to="/profile" onClick={done} data-menu-item="profile">Edit profile</Link>
      <Link role="menuitem" className={styles.item} to="/admin" onClick={done} data-menu-item="admin">Admin</Link>
      <Link role="menuitem" className={styles.item} to="/admin/review" onClick={done} data-menu-item="review">Review queue</Link>
      <Link role="menuitem" className={styles.item} to="/drafts" onClick={done} data-menu-item="drafts">Drafts</Link>
      <Link role="menuitem" className={styles.item} to="/about" onClick={done} data-menu-item="about">About</Link>
      <div role="separator" className={styles.separator} />
      <button type="button" role="menuitem" className={styles.item} onClick={() => signOutAndReload(pathname, fallback)} data-menu-item="sign-out">Sign out</button>
    </>
  );
};

const OwnerItems = ({ pathname, done }) => (
  <>
    <Link role="menuitem" className={styles.item} to="/about" onClick={done} data-menu-item="about">About</Link>
    <a role="menuitem" className={styles.item} href={signInHref(pathname)} data-menu-item="sign-in">Sign in with GitHub</a>
  </>
);

const AvatarMenu = ({ signedIn, variant = 'desktop', onNavigate, initialOpen = false }) => {
  const config = useSiteConfig();
  const { pathname, search } = useLocation();
  const [ownerDevice, setOwnerDevice] = useState(() => isOwnerDevice());
  useEffect(() => setOwnerDevice(isOwnerDevice()), [pathname]);
  const menu = useDropdownMenu(pathname + search, initialOpen);
  const phone = variant === 'phone';
  const face = <AvatarFace photo={config.site.avatarUrl} initial={config.site.title.charAt(0).toUpperCase()} signedIn={signedIn} />;

  if (!signedIn && !ownerDevice) {
    if (phone) return null;
    return (
      <Link to="/about" className={styles.avatarLink} title={'About ' + config.site.title} aria-label={'About ' + config.site.title} data-avatar-menu="visitor">
        {face}
      </Link>
    );
  }
  const done = () => {
    menu.close();
    onNavigate?.();
  };
  const state = signedIn ? 'signed-in' : 'owner-signed-out';
  return (
    <div className={phone ? styles.wrapper + ' ' + styles.phone : styles.wrapper} ref={menu.wrapperRef} data-avatar-menu={state}>
      <button type="button" className={styles.avatarButton} aria-label={signedIn ? 'Account menu, signed in' : 'Account menu'} title={signedIn ? 'Signed in as smnuman' : 'Account'} {...menu.buttonProps}>
        {face}
      </button>
      {menu.open && (
        <div className={styles.dropdown}>
          <div className={styles.menuList} aria-label="Account" {...menu.menuProps}>
            {signedIn ? <SignedInItems config={config} pathname={pathname} done={done} /> : <OwnerItems pathname={pathname} done={done} />}
          </div>
        </div>
      )}
    </div>
  );
};

export default AvatarMenu;
