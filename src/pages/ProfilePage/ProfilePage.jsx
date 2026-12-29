import React, { useEffect } from 'react';
import EditorAuthGate from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';
import AdminSettings from '../AdminPage/AdminSettings';
import { ProfileCard } from '../AdminPage/settingsCards';
import styles from '../AdminPage/AdminPage.module.css';
import panel from '../AdminPage/AdminPanel.module.css';

export const PROFILE_INTRO = 'Personal profile for numansyed.com: name, tagline, bio, photo and social links. Visible only to signed-in site owners.';

export const ProfilePanel = ({ markSignedOut }) => (
  <div className={styles.adminPage} data-profile-page="">
    <div className={panel.wideContainer}>
      <header className={styles.header}>
        <h1 className={styles.heading}>Profile</h1>
        <p className={styles.intro}>{PROFILE_INTRO}</p>
      </header>
      <div className={panel.content} data-profile-content="">
        <AdminSettings part="profile" card={ProfileCard} markSignedOut={markSignedOut} />
      </div>
    </div>
  </div>
);

const ProfilePage = () => {
  const { auth, markSignedOut } = useEditorAuth();

  useEffect(() => {
    document.title = 'Profile | Numan Syed';
  }, []);

  if (auth !== 'signed-in') {
    return <EditorAuthGate auth={auth} title="Profile" />;
  }
  return <ProfilePanel markSignedOut={markSignedOut} />;
};

export default ProfilePage;
