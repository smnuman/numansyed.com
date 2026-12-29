import React from 'react';
import { Link } from 'react-router-dom';
import { useEditorSignedIn } from '../EditorAuth/EditLink';
import { publishHref, reviewBadgeLabel } from './badgeLabels';
import styles from './ReviewBadge.module.css';

export const ReviewBadgeView = ({ visibility, section, slug, signedIn }) => {
  const label = reviewBadgeLabel(visibility);
  if (!label) return null;
  return (
    <>
      {' '}
      <span className={styles.wrap}>
        <span
          className={styles.badge + ' ' + styles[visibility]}
          title={label + ': not public yet'}
          data-review-badge={visibility}
        >
          {label}
        </span>
        {signedIn && slug && (
          <Link
            to={publishHref(section, slug)}
            className={styles.publish}
            title="Open the editor with Visibility set to Public"
            data-publish-link=""
          >
            Publish
          </Link>
        )}
      </span>
    </>
  );
};

const ReviewBadge = (props) => {
  const signedIn = useEditorSignedIn();
  return <ReviewBadgeView {...props} signedIn={signedIn} />;
};

export default ReviewBadge;
