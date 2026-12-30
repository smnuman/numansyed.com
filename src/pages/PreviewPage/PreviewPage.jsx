import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EditorAuthGate from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';
import BlogPostPage from '../BlogPostPage/BlogPostPage';
import FindingDetailPage from '../FindingDetailPage/FindingDetailPage';
import GardenNotePage from '../GardenNotePage/GardenNotePage';
import ReviewDetailPage from '../ReviewDetailPage/ReviewDetailPage';
import TILEntryPage from '../TILPage/TILEntryPage';
import { PREVIEW_PREFIX, buildPreviewEntry, readPreview } from './previewEntry';
import styles from './PreviewPage.module.css';

const PAGES = {
  blog: BlogPostPage,
  findings: FindingDetailPage,
  garden: GardenNotePage,
  reviews: ReviewDetailPage,
  til: TILEntryPage,
};

function usePreviewPayload(key) {
  const [payload, setPayload] = useState(() => readPreview(key));
  useEffect(() => {
    setPayload(readPreview(key));
    const onStorage = (event) => {
      if (event.key === PREVIEW_PREFIX + key) setPayload(readPreview(key));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);
  return payload;
}

const PreviewContent = ({ previewKey }) => {
  const payload = usePreviewPayload(previewKey);
  const built = buildPreviewEntry(payload);
  useEffect(() => {
    document.title = 'Preview: ' + (built?.entry.title || 'post') + ' | Numan Syed';
  }, [built?.entry.title]);
  if (!built) {
    return <p className={styles.empty}>Nothing to preview. Open a post in the editor and choose Preview.</p>;
  }
  const Page = PAGES[built.section];
  return (
    <div data-preview-page={built.section}>
      <div className={styles.banner} role="status">Preview, not published</div>
      <Page entry={built.entry} />
    </div>
  );
};

const PreviewPage = () => {
  const { auth } = useEditorAuth();
  const [searchParams] = useSearchParams();
  if (auth !== 'signed-in') return <EditorAuthGate auth={auth} title="Preview" />;
  return <PreviewContent previewKey={searchParams.get('key') || 'new'} />;
};

export default PreviewPage;
