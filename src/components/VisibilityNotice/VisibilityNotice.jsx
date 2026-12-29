import React from 'react';
import { useEditorSignedIn } from '../EditorAuth/EditLink';
import { useRobotsNoIndex } from '../../hooks/useNoIndexPrivatePages';
import styles from './VisibilityNotice.module.css';

const MESSAGES = {
  unlisted: 'Unlisted: this page opens from its direct link only. It is left out of every list, and search engines are asked not to index it.',
  private: 'Private preview: this page is built only on preview deploys. The live site does not include it.',
};

const VisibilityNotice = ({ visibility }) => {
  const hidden = visibility === 'unlisted' || visibility === 'private';
  const signedIn = useEditorSignedIn();
  useRobotsNoIndex(hidden);
  if (!hidden) return null;
  if (visibility === 'unlisted' && !signedIn) return null;
  return <p className={styles.notice} role="note">{MESSAGES[visibility]}</p>;
};

export default VisibilityNotice;
