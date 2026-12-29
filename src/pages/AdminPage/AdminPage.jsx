import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import EditorAuthGate from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';
import AdminGuide from './AdminGuide';
import AdminSettings from './AdminSettings';
import ReviewQueue from './ReviewQueue';
import styles from './AdminPage.module.css';
import panel from './AdminPanel.module.css';

export const ADMIN_INTRO = 'Private hub for writing, editing and managing numansyed.com. Visible only to signed-in site owners.';

const TABS = [
  { id: 'settings', label: 'Settings' },
  { id: 'review', label: 'Review queue' },
  { id: 'guide', label: 'Guide' },
];

export function adminTab(value) {
  return TABS.some((tab) => tab.id === value) ? value : 'settings';
}

export const AdminPanel = ({ tab, onTab, signOut, markSignedOut }) => (
  <div className={styles.adminPage}>
    <div className={panel.wideContainer}>
      <header className={styles.header}>
        <h1 className={styles.heading}>Admin</h1>
        <p className={styles.intro}>{ADMIN_INTRO}</p>
      </header>
      <div className={panel.tabs} role="tablist" aria-label="Admin sections">
        {TABS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? panel.tabActive : panel.tab} onClick={() => onTab(item.id)} data-admin-tab={item.id}>
            {item.label}
          </button>
        ))}
      </div>
      {tab === 'settings' && <AdminSettings markSignedOut={markSignedOut} />}
      {tab === 'review' && <ReviewQueue markSignedOut={markSignedOut} />}
      {tab === 'guide' && <AdminGuide signOut={signOut} />}
    </div>
  </div>
);

const AdminPage = () => {
  const { auth, signOut, markSignedOut } = useEditorAuth();
  const [params, setParams] = useSearchParams();
  const tab = adminTab(params.get('tab'));

  useEffect(() => {
    document.title = 'Admin | Numan Syed';
  }, []);

  if (auth !== 'signed-in') {
    return <EditorAuthGate auth={auth} title="Admin" />;
  }
  const onTab = (id) => setParams(id === 'settings' ? {} : { tab: id }, { replace: true });
  return <AdminPanel tab={tab} onTab={onTab} signOut={signOut} markSignedOut={markSignedOut} />;
};

export default AdminPage;
