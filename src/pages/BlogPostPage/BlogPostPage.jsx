import React from 'react';
import { useSiteConfig } from '../../config/siteConfig';
import { useParams, Link } from 'react-router-dom';
import { getBlogPostBySlug } from '../../data/blogPosts';
import VisibilityNotice from '../../components/VisibilityNotice/VisibilityNotice';
import styles from './BlogPostPage.module.css';
import ReviewBadge from '../../components/ReviewBadge/ReviewBadge';
import EditLink from '../../components/EditorAuth/EditLink';
import GiscusComments from '../../components/GiscusComments/GiscusComments';
import NotFoundPage from '../NotFoundPage/NotFoundPage';

const BlogPostPage = ({ entry }) => {
  const config = useSiteConfig();
  const showReadTime = config.display.readingTime;
  const profile = config.site;
  const authorFace = (className) => (
    <div className={className}>
      {profile.avatarUrl ? <img className={styles.authorPhoto} src={profile.avatarUrl} alt="" /> : profile.title.charAt(0).toUpperCase()}
    </div>
  );
  const { slug } = useParams();
  const post = entry || getBlogPostBySlug(slug);

  if (!post) {
    return <NotFoundPage />;
  }

  const readTime = showReadTime ? post.readTime : '';
  const tags = post.tags || [];

  return (
    <div className={styles.blogPostPage}>
      <article className={styles.postContent}>
        <VisibilityNotice visibility={post.visibility} />
        <header className={styles.articleHeader}>
          <h1 className={styles.postTitle}>
            {post.title}
            <ReviewBadge visibility={post.visibility} section="blog" slug={post.slug} />
          </h1>
          
          <div className={styles.authorBlock}>
            {authorFace(styles.authorAvatar)}
            <div className={styles.authorInfo}>
              <span className={styles.authorName}>{profile.title}</span>
              <div className={styles.authorMeta}>
                <span className={styles.publishDate}>{post.date}</span>
                <span className={styles.metaDot}>·</span>
                {readTime && <span className={styles.readTime}>{readTime}</span>}
                {readTime && <span className={styles.metaDot}>·</span>}
                <EditLink section="blog" slug={post.slug} className={styles.editLink} />
              </div>
            </div>
          </div>
        </header>

        <div
          className={styles.postBody}
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />

        <footer className={styles.articleFooter}>
          <div className={styles.tagsSection}>
            <span className={styles.tagLabel}>Tags:</span>
            {tags.map(tag => (
              <Link key={tag} to={`/blog?topic=${encodeURIComponent(tag)}`} className={styles.tag}>
                {tag}
              </Link>
            ))}
          </div>
          
          <div className={styles.authorCard}>
            {authorFace(styles.authorCardAvatar)}
            <div className={styles.authorCardInfo}>
              <span className={styles.authorCardName}>Written by {profile.title}</span>
              {profile.intro && <p className={styles.authorCardBio}>{profile.intro}</p>}
            </div>
          </div>

          <Link to="/blog" className={styles.backLink}>
            &larr; Back to Blog
          </Link>
        </footer>

        {!entry && <GiscusComments slug={post.slug} section="blog" />}
      </article>
    </div>
  );
};

export default BlogPostPage;
