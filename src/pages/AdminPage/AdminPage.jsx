import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import EditorAuthGate from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';
import { useSiteConfig } from '../../config/siteConfig';
import AdminGuide from './AdminGuide';
import AdminNav from './AdminNav';
import AdminSettings from './AdminSettings';
import ReviewQueue from './ReviewQueue';
import { adminLocation, adminNav } from './adminRoutes';
import styles from './AdminPage.module.css';
import panel from './AdminPanel.module.css';

export const ADMIN_INTRO = 'Private hub for writing, editing and managing numansyed.com. Visible only to signed-in site owners.';

export const AdminPanel = ({ tab, part, order, signOut, markSignedOut }) => {
  const nav = adminNav(order);
  return (
    <div className={styles.adminPage}>
      <div className={panel.wideContainer}>
        <header className={styles.header}>
          <h1 className={styles.heading}>Admin</h1>
          <p className={styles.intro}>{ADMIN_INTRO}</p>
        </header>
        <div className={panel.layout}>
          <AdminNav nav={nav} tab={tab} part={part} />
          <div className={panel.content} data-admin-content={tab + '/' + part}>
            {tab === 'settings' && <AdminSettings part={part} markSignedOut={markSignedOut} />}
            {tab === 'review' && <ReviewQueue part={part} markSignedOut={markSignedOut} />}
            {tab === 'guide' && <AdminGuide part={part} signOut={signOut} />}
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminPage = () => {
  const { auth, signOut, markSignedOut } = useEditorAuth();
  const { pathname, search } = useLocation();
  const config = useSiteConfig();
  const place = adminLocation(pathname, search);

  useEffect(() => {
    document.title = 'Admin | Numan Syed';
  }, []);

  if (place.redirect) return <Navigate to={place.redirect} replace />;
  if (auth !== 'signed-in') {
    return <EditorAuthGate auth={auth} title="Admin" />;
  }
  return (
    <AdminPanel
      tab={place.tab}
      part={place.part}
      order={config.sections.order}
      signOut={signOut}
      markSignedOut={markSignedOut}
    />
  );
};

export default AdminPage;
