import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { marked } from 'marked';
import styles from './EditorPage.module.css';
import postStyles from '../BlogPostPage/BlogPostPage.module.css';
import EditorAuthGate, { SignOutButton } from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

marked.setOptions({ gfm: true, breaks: false });

function slugify(text) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}

function displayDate(isoDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [year, month, day] = isoDate.split('-').map(Number);
  return MONTHS[month - 1] + ' ' + day + ', ' + year;
}

function estimateReadTime(body, format) {
  const text = format === 'html' ? body.replace(/<[^>]+>/g, ' ') : body;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200)) + ' min read';
}

function unquote(value) {
  const text = value.trim();
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    return text.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) {
    return text.slice(1, -1).replace(/''/g, "'");
  }
  return text;
}

export function parsePostFile(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const fields = {
    title: '', slug: '', date: '', display_date: '', excerpt: '', tags: [], format: 'markdown', draft: false, read_time: '',
  };
  const body = match ? content.slice(match[0].length) : content;
  const lines = match ? match[1].split(/\r?\n/) : [];
  let inTags = false;

  for (const line of lines) {
    const item = line.match(/^\s+-\s+(.*)$/);
    if (inTags && item) {
      fields.tags.push(unquote(item[1]));
      continue;
    }
    const pair = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!pair) continue;
    inTags = pair[1] === 'tags';
    const value = pair[2].trim();
    if (pair[1] === 'tags') {
      if (value.startsWith('[')) {
        fields.tags = value.slice(1, -1).split(',').map(unquote).filter(Boolean);
      } else if (value) {
        fields.tags = value.split(',').map(unquote).filter(Boolean);
      }
    } else if (pair[1] === 'draft') {
      fields.draft = unquote(value).toLowerCase() === 'true';
    } else if (pair[1] in fields) {
      fields[pair[1]] = pair[1] === 'date' ? value.replace(/^["']|["']$/g, '') : unquote(value);
    }
  }

  if (fields.format !== 'html') fields.format = 'markdown';
  return { ...fields, body: body.replace(/^(?:[ \t]*\n)+/, '').replace(/\s+$/, '') };
}

export function authMessage(status) {
  if (status === 401) {
    return 'You are signed out. Sign in with GitHub to use the editor.';
  }
  if (status === 503) {
    return 'Editor is not configured yet.';
  }
  return '';
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function versionsFrom(data) {
  return {
    livePath: data.livePath || '',
    liveSha: data.liveSha || '',
    draftPath: data.draftPath || '',
    draftSha: data.draftSha || '',
    hasLiveVersion: Boolean(data.hasLiveVersion),
    hasDraftEdit: Boolean(data.hasDraftEdit),
  };
}

const emptyForm = () => ({
  title: '',
  slug: '',
  date: todayIso(),
  excerpt: '',
  tags: '',
  body: '',
  format: 'markdown',
});

const LivePreview = ({ form, readTime, displayDateText }) => {
  const html = form.format === 'html' ? form.body : marked.parse(form.body);
  const tags = form.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  return (
    <div className={styles.previewFrame}>
      <p className={styles.previewNote}>Live preview, shown the way the post appears on the blog.</p>
      <article className={postStyles.postContent}>
        <header className={postStyles.articleHeader}>
          <h1 className={postStyles.postTitle}>{form.title || 'Untitled post'}</h1>
          <div className={postStyles.authorBlock}>
            <div className={postStyles.authorAvatar}>N</div>
            <div className={postStyles.authorInfo}>
              <span className={postStyles.authorName}>Numan Syed</span>
              <div className={postStyles.authorMeta}>
                <span className={postStyles.publishDate}>{displayDateText}</span>
                <span className={postStyles.metaDot}>·</span>
                <span className={postStyles.readTime}>{readTime}</span>
              </div>
            </div>
          </div>
        </header>

        <div className={postStyles.postBody} dangerouslySetInnerHTML={{ __html: html }} />

        <footer className={postStyles.articleFooter}>
          <div className={postStyles.tagsSection}>
            <span className={postStyles.tagLabel}>Tags:</span>
            {tags.map((tag) => (
              <span key={tag} className={postStyles.tag}>{tag}</span>
            ))}
          </div>
          <div className={postStyles.authorCard}>
            <div className={postStyles.authorCardAvatar}>N</div>
            <div className={postStyles.authorCardInfo}>
              <span className={postStyles.authorCardName}>Written by Numan Syed</span>
              <p className={postStyles.authorCardBio}>
                Software engineer, writer, and chronic tinkerer. Writing about systems programming, developer tooling, and lessons from breaking things.
              </p>
            </div>
          </div>
          <span className={postStyles.backLink}>&larr; Back to Blog</span>
        </footer>
      </article>
    </div>
  );
};

const Editor = ({ signOut, markSignedOut, markUnconfigured }) => {
  const { slug: routeSlug } = useParams();
  const editing = Boolean(routeSlug);
  const [form, setForm] = useState(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [versions, setVersions] = useState({ livePath: '', liveSha: '', draftPath: '', draftSha: '', hasLiveVersion: false, hasDraftEdit: false });
  const [saved, setSaved] = useState({ exists: false, draft: false, readTime: '', displayDate: '' });
  const [tab, setTab] = useState('write');
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState('');
  const [status, setStatus] = useState(null);

  useEffect(() => {
    document.title = editing ? 'Edit post | Numan Syed' : 'Write | Numan Syed';
  }, [editing]);

  useEffect(() => {
    if (!editing) {
      setForm(emptyForm());
      setVersions({ livePath: '', liveSha: '', draftPath: '', draftSha: '', hasLiveVersion: false, hasDraftEdit: false });
      setSaved({ exists: false, draft: false, readTime: '', displayDate: '' });
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setStatus(null);
    fetch('/api/posts?slug=' + encodeURIComponent(routeSlug), { credentials: 'same-origin' })
      .then(async (response) => {
        const data = await readJson(response);
        if (cancelled) return;
        if (!response.ok) {
          if (response.status === 401) markSignedOut();
          if (response.status === 503) markUnconfigured();
          setStatus({
            kind: 'error',
            text: authMessage(response.status) || data.error || 'Could not load this post.',
          });
          return;
        }
        const parsed = parsePostFile(data.content || '');
        setForm({
          title: parsed.title,
          slug: parsed.slug || routeSlug,
          date: parsed.date,
          excerpt: parsed.excerpt,
          tags: parsed.tags.join(', '),
          body: parsed.body,
          format: parsed.format,
        });
        setVersions(versionsFrom(data));
        setSaved({
          exists: true,
          draft: Boolean(data.draft) || parsed.draft,
          readTime: parsed.read_time,
          displayDate: parsed.display_date,
        });
      })
      .catch(() => {
        if (!cancelled) setStatus({ kind: 'error', text: 'Could not reach the editor API.' });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editing, routeSlug]);

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'title' && !editing && !slugTouched) next.slug = slugify(value);
      return next;
    });
    if (key === 'slug') setSlugTouched(true);
  };

  const previewReadTime = useMemo(() => {
    if (saved.readTime) return saved.readTime;
    return estimateReadTime(form.body, form.format);
  }, [saved.readTime, saved.displayDate, form.date, form.body, form.format]);

  const validate = () => {
    if (!form.title.trim()) return 'Add a title before saving.';
    if (!SLUG_RE.test(form.slug)) return 'Slug must use lowercase letters, numbers, and single hyphens.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return 'Date must be YYYY-MM-DD.';
    if (!form.body.trim()) return 'Write something in the body before saving.';
    return '';
  };

  const save = (draft) => async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setStatus({ kind: 'error', text: problem });
      return;
    }
    setSaving(draft ? 'draft' : 'publish');
    setStatus({ kind: 'info', text: draft ? 'Saving draft to GitHub...' : 'Publishing to GitHub...' });
    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          slug: form.slug,
          date: form.date,
          excerpt: form.excerpt.trim(),
          tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
          body: form.body,
          format: form.format,
          draft,
          sha: versions.liveSha || versions.draftSha,
          path: versions.livePath || versions.draftPath,
          liveSha: versions.liveSha,
          draftSha: versions.draftSha,
        }),
      });
      const data = await readJson(response);
      if (!response.ok) {
        if (response.status === 401) markSignedOut();
        if (response.status === 503) markUnconfigured();
        setStatus({
          kind: 'error',
          text: authMessage(response.status) || data.error || 'Saving failed (HTTP ' + response.status + ').',
        });
        return;
      }
      setVersions(versionsFrom(data));
      setSaved((prev) => ({ ...prev, exists: true, draft }));
      setStatus({
        kind: 'success',
        draft,
        text: draft
          ? (data.hasDraftEdit
            ? 'Draft edit saved. The live post is unchanged for visitors until you publish.'
            : 'Draft saved. It stays hidden from the blog until you publish it.')
          : 'Post published.',
        commitUrl: data.commitUrl || '',
        slug: data.slug || form.slug,
      });
    } catch {
      setStatus({ kind: 'error', text: 'Could not reach the editor API.' });
    } finally {
      setSaving('');
    }
  };

  if (loading) {
    return (
      <div className={styles.editorPage}>
        <p className={styles.loading}>Loading post...</p>
      </div>
    );
  }

  const htmlPost = form.format === 'html';
  const busy = Boolean(saving) || (editing && !versions.liveSha && !versions.draftSha);
  let badge = 'New post';
  if (versions.hasDraftEdit) badge = 'Draft edit (live post unchanged)';
  else if (saved.exists) badge = saved.draft ? 'Draft' : 'Published';

  return (
    <div className={styles.editorPage}>
      <form className={tab === 'preview' ? styles.editorWide : styles.editor} onSubmit={save(false)}>
        <div className={styles.topBar}>
          <div className={styles.titleGroup}>
            <h1 className={styles.heading}>{editing ? 'Edit post' : 'Write a post'}</h1>
            <span className={(saved.exists && saved.draft) || versions.hasDraftEdit ? styles.badgeDraft : styles.badge}>{badge}</span>
          </div>
          <div className={styles.actions}>
            <Link to="/drafts" className={styles.draftsLink}>Drafts</Link>
            <SignOutButton onSignOut={signOut} />
            <button type="button" className={styles.draftButton} onClick={save(true)} disabled={busy}>
              {saving === 'draft' ? 'Saving...' : 'Save Draft'}
            </button>
            <button type="submit" className={styles.saveButton} disabled={busy}>
              {saving === 'publish' ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </div>

        <label className={styles.field}>
          <span className={styles.label}>Title</span>
          <input
            className={styles.titleInput}
            type="text"
            value={form.title}
            onChange={update('title')}
            placeholder="Title"
          />
        </label>

        <div className={styles.row}>
          <label className={styles.field}>
            <span className={styles.label}>Slug</span>
            <input className={styles.input} type="text" value={form.slug} onChange={update('slug')} placeholder="post-slug" />
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Date</span>
            <input className={styles.input} type="date" value={form.date} onChange={update('date')} />
          </label>
        </div>

        <label className={styles.field}>
          <span className={styles.label}>Excerpt</span>
          <textarea className={styles.excerptInput} rows={2} value={form.excerpt} onChange={update('excerpt')} />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>Tags (comma-separated)</span>
          <input className={styles.input} type="text" value={form.tags} onChange={update('tags')} placeholder="Git, GitHub" />
        </label>

        <div className={styles.bodyHeader}>
          <div className={styles.tabs} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'write'}
              className={tab === 'write' ? styles.tabActive : styles.tab}
              onClick={() => setTab('write')}
            >
              Write
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'preview'}
              className={tab === 'preview' ? styles.tabActive : styles.tab}
              onClick={() => setTab('preview')}
            >
              Live Preview
            </button>
          </div>
          <span className={styles.formatNote}>{htmlPost ? 'HTML body' : 'Markdown body'}</span>
        </div>

        {tab === 'write' ? (
          <textarea
            className={styles.bodyInput}
            value={form.body}
            onChange={update('body')}
            placeholder={htmlPost ? 'HTML content' : 'Tell your story...'}
            spellCheck={!htmlPost}
          />
        ) : (
          <LivePreview form={form} readTime={previewReadTime} displayDateText={displayDate(form.date)} />
        )}

        {status && (
          <div className={status.kind === 'error' ? styles.statusError : styles.status} role="status">
            <p>{status.text}</p>
            {status.kind === 'success' && (
              <p>
                {status.commitUrl && (
                  <>
                    <a href={status.commitUrl} target="_blank" rel="noreferrer">View the commit on GitHub</a>
                    {'. '}
                  </>
                )}
                {status.draft ? (
                  <>You can find it later on the <Link to="/drafts">Drafts</Link> page.</>
                ) : (
                  <>
                    Cloudflare Pages rebuilds the site automatically, so it appears on{' '}
                    <Link to={'/blog/' + status.slug}>/blog/{status.slug}</Link> in a minute or two.
                  </>
                )}
              </p>
            )}
          </div>
        )}
      </form>
    </div>
  );
};

const EditorPage = () => {
  const { slug } = useParams();
  const { auth, signOut, markSignedOut, markUnconfigured } = useEditorAuth();

  useEffect(() => {
    if (auth !== 'signed-in') document.title = slug ? 'Edit post | Numan Syed' : 'Write | Numan Syed';
  }, [auth, slug]);

  if (auth !== 'signed-in') {
    return <EditorAuthGate auth={auth} title={slug ? 'Edit post' : 'Write a post'} />;
  }
  return (
    <Editor
      key={slug || 'new'}
      signOut={signOut}
      markSignedOut={markSignedOut}
      markUnconfigured={markUnconfigured}
    />
  );
};

export default EditorPage;
