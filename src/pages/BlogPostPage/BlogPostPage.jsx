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

const BlogPostPage = () => {
  const showReadTime = useSiteConfig().display.readingTime;
  const { slug } = useParams();
  const post = getBlogPostBySlug(slug);

  if (!post) {
    return <NotFoundPage />;
  }

  const readTime = post.readTime || '5 min read';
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
            <div className={styles.authorAvatar}>N</div>
            <div className={styles.authorInfo}>
              <span className={styles.authorName}>{post.author}</span>
              <div className={styles.authorMeta}>
                <span className={styles.publishDate}>{post.date}</span>
                <span className={styles.metaDot}>·</span>
                {showReadTime && <span className={styles.readTime}>{readTime}</span>}
                {showReadTime && <span className={styles.metaDot}>·</span>}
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
            <div className={styles.authorCardAvatar}>N</div>
            <div className={styles.authorCardInfo}>
              <span className={styles.authorCardName}>Written by {post.author}</span>
              <p className={styles.authorCardBio}>
                Software engineer, writer, and chronic tinkerer. Writing about systems programming, developer tooling, and lessons from breaking things.
              </p>
            </div>
          </div>

          <Link to="/blog" className={styles.backLink}>
            &larr; Back to Blog
          </Link>
        </footer>

        <GiscusComments slug={post.slug} section="blog" />
      </article>
    </div>
  );
};

export default BlogPostPage;
