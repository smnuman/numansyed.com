import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTilEntryBySlug } from '../../data/tilEntries';
import TilEntry from './TilEntry';
import VisibilityNotice from '../../components/VisibilityNotice/VisibilityNotice';
import NotFoundPage from '../NotFoundPage/NotFoundPage';
import GiscusComments from '../../components/GiscusComments/GiscusComments';
import styles from './TILPage.module.css';

const TILEntryPage = ({ entry: previewEntry }) => {
  const { slug } = useParams();
  const entry = previewEntry || getTilEntryBySlug(slug);

  if (!entry) {
    return <NotFoundPage />;
  }

  return (
    <div className={styles.tilPage}>
      <header className={styles.pageHeader}>
        <Link to="/til" className={styles.clearFilter}>All Today I learned entries</Link>
      </header>
      <VisibilityNotice visibility={entry.visibility} />
      <div className={styles.entryList}>
        <TilEntry entry={entry} />
      </div>
      {!previewEntry && <GiscusComments slug={'til-' + entry.slug} section="til" />}
    </div>
  );
};

export default TILEntryPage;
