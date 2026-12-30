import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { marked } from 'marked';
import styles from './EditorPage.module.css';
import postStyles from '../BlogPostPage/BlogPostPage.module.css';
import EditorAuthGate from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';
import { applyMarkdownFormat, shortcutAction } from './markdownToolbar';
import { requestedVisibilityChange, pendingVisibilityText } from './visibilityRequest';
import { SECTIONS, SECTION_IDS, sectionLabel, authMessage, newPostSection, editRouteSection, readWriteSection, rememberWriteSection, VISIBILITY_OPTIONS, normalizeVisibility } from './editorSections';
import RichEditor from '../../components/RichEditor/RichEditor';
import { useSiteConfig } from '../../config/siteConfig';
import { defaultEditorMode, hasUnsupportedRichSyntax, richModeNote } from '../../components/RichEditor/markdownCodec';
import { getFindingBySlug } from '../../data/findings';
import { readTimeText } from '../../data/readTime';
import { previewKey, previewWindowName, writePreview } from '../PreviewPage/previewEntry';
import { MetaFold, MetaSummary, useMetaFold } from './MetaFold';
import { CancelDialog, useCancelEditor } from './EditorCancel';
import findingStyles from '../FindingDetailPage/FindingDetailPage.module.css';
import { findingNiches } from '../../data/findings';
import { NEW_NICHE, nicheOptions, matchNiche, resolveNiche } from './nicheOptions';

export { SECTIONS, sectionLabel, authMessage };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function publicPath(section, slug) {
  if (section === 'til') return '/til';
  return '/' + section + '/' + slug;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const TOOLBAR_BUTTONS = [
  { action: 'bold', label: 'B', title: 'Bold (Cmd+B / Ctrl+B)', style: { fontWeight: 700 } },
  { action: 'italic', label: 'I', title: 'Italic (Cmd+I / Ctrl+I)', style: { fontStyle: 'italic' } },
  { action: 'h2', label: 'H2', title: 'Heading 2' },
  { action: 'h3', label: 'H3', title: 'Heading 3' },
  { action: 'link', label: 'Link', title: 'Link (Cmd+K / Ctrl+K)' },
  { action: 'bullet', label: '• List', title: 'Bullet list' },
  { action: 'numbered', label: '1. List', title: 'Numbered list' },
  { action: 'quote', label: 'Quote', title: 'Quote' },
  { action: 'code', label: '</>', title: 'Inline code' },
  { action: 'codeblock', label: '{ }', title: 'Code block' },
  { action: 'divider', label: '―', title: 'Divider' },
  { action: 'image', label: 'Image', title: 'Image' },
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

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function countFigures(body) {
  return ((body || '').match(/<figure\b/gi) || []).length;
}

function figureLossText(before, after, draft) {
  const action = draft ? 'Remove pictures and save' : 'Remove pictures and publish';
  return 'Not saved: this change drops ' + (before - after) + ' of the ' + before + ' <figure> pictures the post had when it was opened. '
    + 'To keep them, restore the picture markup in Markdown mode or reload the post to discard the change. '
    + 'To remove them on purpose, choose "' + action + '".';
}

const VISIBILITY_WORD = { public: 'Public', unlisted: 'Unlisted', private: 'Private' };

function editorBadge(saved, versions, visibility) {
  if (!saved.exists) return { text: 'New post', published: false, note: 'Not saved yet.' };
  const live = versions.hasDraftEdit || !saved.draft;
  if (live && saved.visibility === 'public') {
    const base = versions.hasDraftEdit ? 'Edit · Published · draft saved' : 'Edit · Published';
    if (visibility === 'public') return { text: base, published: true, note: 'Live and public.' };
    return {
      text: base + ' → ' + VISIBILITY_WORD[visibility],
      published: true,
      note: 'Live and public now. Publishing makes it ' + VISIBILITY_WORD[visibility].toLowerCase() + '.',
    };
  }
  if (visibility === 'public') return { text: 'Draft', published: false, note: 'Not public yet. Publishing makes it public.' };
  return { text: 'Draft · ' + VISIBILITY_WORD[visibility], published: false, note: 'Not public.' };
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

const emptyForm = (section, visibility = 'public') => ({
  section,
  title: '',
  slug: '',
  date: todayIso(),
  excerpt: '',
  tags: '',
  stage: 'seedling',
  niche: 'General',
  source: '',
  sourceUrl: '',
  category: '',
  rating: '5',
  body: '',
  format: 'markdown',
  visibility,
});

function formFromData(data, routeSlug, sourceSection) {
  const target = SECTION_IDS.includes(data.target_section) ? data.target_section : sourceSection;
  return {
    section: target,
    title: data.title || '',
    slug: data.slug || routeSlug,
    date: data.date || todayIso(),
    excerpt: data.excerpt || '',
    tags: Array.isArray(data.tags) ? data.tags.join(', ') : '',
    stage: data.stage || 'seedling',
    niche: data.niche || 'General',
    source: data.source || '',
    sourceUrl: data.source_url || '',
    category: data.category || '',
    rating: data.rating === null || data.rating === undefined ? '5' : String(data.rating),
    body: data.body || '',
    format: data.format || 'markdown',
    visibility: normalizeVisibility(data.visibility),
  };
}

const NicheField = ({ niche, creating, newNiche, onSelect, onNewNiche }) => {
  const newNicheRef = useRef(null);
  const options = useMemo(() => nicheOptions(findingNiches, niche), [niche]);
  const selected = creating ? NEW_NICHE : matchNiche(options, niche);

  useEffect(() => {
    if (creating) newNicheRef.current?.focus();
  }, [creating]);

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor="finding-niche">Niche</label>
      <select
        id="finding-niche"
        className={styles.input}
        value={selected}
        onChange={(event) => onSelect(event.target.value)}
      >
        <option value="" disabled>Select a niche</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
        <option value={NEW_NICHE}>+ Create new niche...</option>
      </select>
      {creating && (
        <input
          ref={newNicheRef}
          className={styles.input + ' ' + styles.newNicheInput}
          type="text"
          value={newNiche}
          onChange={(event) => onNewNiche(event.target.value)}
          placeholder="Enter new niche name"
          aria-label="New niche name"
        />
      )}
    </div>
  );
};

const MarkdownToolbar = ({ onAction, disabled }) => (
  <div className={styles.toolbar} role="toolbar" aria-label="Markdown formatting">
    {TOOLBAR_BUTTONS.map((button) => (
      <button
        key={button.action}
        type="button"
        className={styles.toolbarButton}
        title={button.title}
        aria-label={button.title}
        disabled={disabled}
        style={button.style}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => onAction(button.action)}
      >
        {button.label}
      </button>
    ))}
  </div>
);

const FindingPreview = ({ form, html, displayDateText, readTime, headerImage }) => {
  const tags = form.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  const image = headerImage && headerImage.image ? headerImage : null;
  return (
    <div className={styles.previewFrame}>
      <p className={styles.previewNote}>Live preview, shown the way the post appears in Findings.</p>
      <article className={findingStyles.storyContent}>
        <header className={findingStyles.storyHeader}>
          <h1 className={findingStyles.storyTitle}>{form.title || 'Untitled post'}</h1>
          <div className={findingStyles.metaLine}>
            <span>{displayDateText}</span>
            <span className={findingStyles.metaDot}>·</span>
            <span>{readTime}</span>
          </div>
        </header>

        {image && (
          <figure className={findingStyles.headerFigure}>
            <img
              className={image.imageDark ? findingStyles.themeLight : undefined}
              src={image.image}
              alt={image.imageAlt}
              width="1400"
              height="720"
              decoding="async"
            />
            {image.imageDark && (
              <img
                className={findingStyles.themeDark}
                src={image.imageDark}
                alt={image.imageAlt}
                width="1400"
                height="720"
                decoding="async"
              />
            )}
          </figure>
        )}

        <div className={findingStyles.storyBody} dangerouslySetInnerHTML={{ __html: html }} />

        <footer className={findingStyles.storyFooter}>
          {tags.length > 0 && (
            <div className={findingStyles.tagsSection}>
              {tags.map((tag) => (
                <span key={tag} className={findingStyles.tag}>{tag}</span>
              ))}
            </div>
          )}
        </footer>
      </article>
    </div>
  );
};

const LivePreview = ({ form, readTime, displayDateText, headerImage }) => {
  const html = form.format === 'html' ? form.body : marked.parse(form.body);
  const tags = form.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  if (form.section === 'findings') {
    return <FindingPreview form={form} html={html} displayDateText={displayDateText} readTime={readTime} headerImage={headerImage} />;
  }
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
          <span className={postStyles.backLink}>&larr; Back</span>
        </footer>
      </article>
    </div>
  );
};

const Editor = ({ routeSlug, sourceSection, initialSection, requestedVisibility, markSignedOut, markUnconfigured }) => {
  const editing = Boolean(routeSlug);
  const { writing } = useSiteConfig();
  const [form, setForm] = useState(() => emptyForm(initialSection, writing.defaultVisibility));
  const [slugTouched, setSlugTouched] = useState(false);
  const [versions, setVersions] = useState({ livePath: '', liveSha: '', draftPath: '', draftSha: '', hasLiveVersion: false, hasDraftEdit: false });
  const [saved, setSaved] = useState({ exists: false, draft: false, displayDate: '' });
  const [tab, setTab] = useState('write');
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState('');
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState(writing.editorMode);
  const [creatingNiche, setCreatingNiche] = useState(false);
  const [newNiche, setNewNiche] = useState('');
  const modeChosen = useRef(false);
  const bodyRef = useRef(null);
  const pendingSelection = useRef(null);
  const loadedFigures = useRef(0);

  useEffect(() => {
    document.title = editing ? 'Edit post | Numan Syed' : 'Write | Numan Syed';
  }, [editing]);

  useEffect(() => {
    if (!editing) {
      setForm(emptyForm(initialSection, writing.defaultVisibility));
      setCreatingNiche(false);
      setNewNiche('');
      setMode(writing.editorMode);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setStatus(null);
    fetch('/api/posts?section=' + encodeURIComponent(sourceSection) + '&slug=' + encodeURIComponent(routeSlug), { credentials: 'same-origin' })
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
        const loaded = formFromData(data, routeSlug, sourceSection);
        const pendingVisibility = requestedVisibilityChange(requestedVisibility, loaded.visibility);
        if (pendingVisibility) {
          loaded.visibility = pendingVisibility;
          setStatus({ kind: 'info', text: pendingVisibilityText(pendingVisibility) });
        }
        setForm(loaded);
        loadedFigures.current = countFigures(loaded.body);
        setCreatingNiche(false);
        setNewNiche('');
        if (!modeChosen.current) setMode(defaultEditorMode(loaded.format, loaded.body));
        setVersions(versionsFrom(data));
        setSaved({
          exists: true,
          draft: Boolean(data.draft),
          visibility: normalizeVisibility(data.visibility),
                displayDate: data.display_date || '',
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
  }, [editing, routeSlug, sourceSection]);

  useLayoutEffect(() => {
    const pending = pendingSelection.current;
    if (!pending || !bodyRef.current) return;
    pendingSelection.current = null;
    bodyRef.current.focus();
    bodyRef.current.setSelectionRange(pending.start, pending.end);
  });

  const applyFormat = (action) => {
    const textarea = bodyRef.current;
    if (!textarea) return;
    const result = applyMarkdownFormat(action, textarea.value, textarea.selectionStart, textarea.selectionEnd);
    pendingSelection.current = { start: result.start, end: result.end };
    setForm((prev) => ({ ...prev, body: result.value }));
  };

  const onBodyKeyDown = (event) => {
    const action = shortcutAction(event);
    if (!action || form.format === 'html') return;
    event.preventDefault();
    applyFormat(action);
  };

  const selectNiche = (value) => {
    if (value === NEW_NICHE) {
      setCreatingNiche(true);
      return;
    }
    setCreatingNiche(false);
    setNewNiche('');
    setForm((prev) => ({ ...prev, niche: value }));
  };

  const update = (key) => (event) => {
    const value = event.target.value;
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'title' && !editing && !slugTouched) next.slug = slugify(value);
      return next;
    });
    if (key === 'slug') setSlugTouched(true);
    if (key === 'section' && !editing) rememberWriteSection(value);
  };

  const meta = useMetaFold(editing);
  const previewStorageKey = previewKey(editing ? sourceSection : form.section, editing ? routeSlug : '');
  const leaveTo = editing
    ? (versions.hasLiveVersion ? publicPath(sourceSection, routeSlug) : '/drafts')
    : '/' + (SECTION_IDS.includes(initialSection) ? initialSection : '');
  const cancel = useCancelEditor({ form, ready: !loading, resetKey: editing + '/' + sourceSection + '/' + routeSlug, fallbackPath: leaveTo, previewKey: previewStorageKey });

  const openPreview = () => {
    const key = previewStorageKey;
    const existing = form.section === 'findings' && editing ? getFindingBySlug(routeSlug) : null;
    writePreview(key, {
      ...form,
      sources: existing?.sources || [],
      image: existing?.image || '',
      imageDark: existing?.imageDark || '',
      imageAlt: existing?.imageAlt || '',
    });
    window.open('/preview?key=' + encodeURIComponent(key), previewWindowName(key));
  };

  const previewReadTime = useMemo(() => readTimeText(form.body, form.format), [form.body, form.format]);

  const validate = () => {
    if (!form.title.trim()) return { text: 'Add a title before saving.', field: 'post-title' };
    if (!SLUG_RE.test(form.slug)) return { text: 'Slug must use lowercase letters, numbers, and single hyphens.', field: 'meta-slug' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) return { text: 'Date must be YYYY-MM-DD.', field: 'meta-date' };
    if (!form.body.trim()) return { text: 'Write something in the body before saving.', field: '' };
    if (form.section === 'reviews') {
      const rating = Number(form.rating);
      if (!Number.isFinite(rating) || rating < 0 || rating > 5) return { text: 'Rating must be a number from 0 to 5.', field: 'meta-rating' };
    }
    if (form.section === 'findings' && form.sourceUrl.trim() && !/^https?:\/\/\S+$/.test(form.sourceUrl.trim())) {
      return { text: 'Source URL must start with http:// or https://.', field: 'meta-source-url' };
    }
    return null;
  };

  const save = (draft) => (event) => {
    event.preventDefault();
    submit(draft, false);
  };

  const submit = async (draft, allowFigureLoss) => {
    const problem = validate();
    if (problem) {
      setStatus({ kind: 'error', text: problem.text });
      if (problem.field) meta.reveal(problem.field);
      return { saved: false, focusMoved: Boolean(problem.field) };
    }
    const figures = countFigures(form.body);
    if (!allowFigureLoss && figures < loadedFigures.current) {
      setStatus({ kind: 'error', figureLoss: { draft }, text: figureLossText(loadedFigures.current, figures, draft) });
      return { saved: false };
    }
    setSaving(draft ? 'draft' : 'publish');
    setStatus({ kind: 'info', text: draft ? 'Saving draft to GitHub...' : 'Publishing to GitHub...' });
    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: form.section,
          sourceSection: editing ? sourceSection : form.section,
          title: form.title.trim(),
          slug: form.slug,
          date: form.date,
          excerpt: form.excerpt.trim(),
          tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
          stage: form.stage,
          niche: resolveNiche(form.section === 'findings' && creatingNiche, newNiche, form.niche),
          source: form.source.trim(),
          source_url: form.sourceUrl.trim(),
          category: form.category.trim(),
          rating: Number(form.rating),
          body: form.body,
          format: form.format,
          visibility: form.visibility,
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
        return { saved: false };
      }
      setVersions(versionsFrom(data));
      setSaved((prev) => ({ ...prev, exists: true, draft, visibility: data.hasDraftEdit ? prev.visibility : form.visibility }));
      cancel.markClean(form);
      loadedFigures.current = figures;
      const moved = !draft && editing && form.section !== sourceSection;
      setStatus({
        kind: 'success',
        draft,
        text: draft
          ? (data.hasDraftEdit
            ? 'Draft edit saved. The live post is unchanged for visitors until you publish.'
            : 'Draft saved. It stays hidden from the site until you publish it.')
          : (moved
            ? 'Post published in ' + sectionLabel(form.section) + ' and removed from ' + sectionLabel(sourceSection) + '.'
            : 'Post published.'),
        commitUrl: data.commitUrl || '',
        slug: data.slug || form.slug,
        section: data.section || form.section,
        moved,
      });
      return { saved: true };
    } catch {
      setStatus({ kind: 'error', text: 'Could not reach the editor API.' });
      return { saved: false };
    } finally {
      setSaving('');
    }
  };

  // Save draft & leave: the same save as Save Draft, then the same exit as Discard. On any failure the dialog closes and the editor stays.
  const saveAndLeave = async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    const result = await submit(true, false);
    leavingRef.current = false;
    setLeaving(false);
    if (result.saved) cancel.discard();
    else cancel.keepEditing(!result.focusMoved);
  };

  if (loading) {
    return (
      <div className={styles.editorPage}>
        <p className={styles.loading}>Loading post...</p>
      </div>
    );
  }

  const htmlPost = form.format === 'html';
  const richBlocked = hasUnsupportedRichSyntax(form.body);
  const richMode = mode === 'rich' && !htmlPost && !richBlocked;
  const richDisabledNote = richBlocked && !htmlPost
    ? 'Rich mode is off for this post because it uses raw HTML, a table, or a task list, which Rich mode would rewrite.'
    : '';
  const modeNote = richMode ? '' : richModeNote(form.format, form.body);
  const chooseMode = (next) => {
    if (next === 'rich' && richBlocked) return;
    modeChosen.current = true;
    setMode(next);
  };
  const busy = Boolean(saving) || (editing && !versions.liveSha && !versions.draftSha);
  const sectionChanged = editing && saved.exists && form.section !== sourceSection;
  const badge = editorBadge(saved, versions, form.visibility);

  return (
    <div className={styles.editorPage}>
      <form ref={cancel.formRef} className={tab === 'preview' ? styles.editorWide : styles.editor} onSubmit={save(false)}>
        <div className={styles.pageHeader}>
          <div className={styles.topBar}>
            <div className={styles.titleGroup}>
              <h1 className={styles.heading}>{editing ? 'Edit post' : 'Write a post'}</h1>
              <span className={badge.published ? styles.badge : styles.badgeDraft} title={badge.note} data-editor-badge>{badge.text}</span>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.cancelButton} onClick={cancel.cancel} data-cancel-editor title="Leave without saving. Saved drafts and published posts are not touched.">
                Cancel
              </button>
              <button type="button" className={styles.draftButton} onClick={openPreview} data-open-preview title="Open this version in a new tab, as visitors would see it. Nothing is saved.">
                Preview
              </button>
              <button type="button" className={styles.draftButton} onClick={save(true)} disabled={busy}>
                {saving === 'draft' ? 'Saving...' : 'Save Draft'}
              </button>
              <button type="submit" className={styles.saveButton} disabled={busy}>
                {saving === 'publish' ? 'Publishing...' : 'Publish'}
              </button>
            </div>
          </div>

          {!meta.open && <MetaSummary form={form} onOpen={meta.toggle} />}
          <MetaFold id="meta-header" open={meta.open}>
          <div className={styles.row + ' ' + styles.headerRow}>
            <label className={styles.field}>
              <span className={styles.label}>Section</span>
              <select className={styles.input} value={form.section} onChange={update('section')}>
                {SECTIONS.map((section) => (
                  <option key={section.id} value={section.id}>{section.label}</option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Slug</span>
              <input id="meta-slug" className={styles.input} type="text" value={form.slug} onChange={update('slug')} placeholder="post-slug" />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Date</span>
              <input id="meta-date" className={styles.input} type="date" value={form.date} onChange={update('date')} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Visibility</span>
              <select className={styles.input} value={form.visibility} onChange={update('visibility')}>
                {VISIBILITY_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>
          </MetaFold>
        </div>

        <div className={styles.field}>
          <div className={styles.titleLabelRow}>
            <label className={styles.label} htmlFor="post-title">Title</label>
            <button
              type="button"
              className={styles.metaToggle}
              aria-expanded={meta.open}
              aria-controls="meta-header meta-top meta-bottom"
              onClick={meta.toggle}
              data-meta-toggle
            >
              {meta.open ? 'Hide meta' : 'Edit meta'}
              <svg className={meta.open ? styles.chevronUp : styles.chevron} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" data-chevron={meta.open ? 'up' : 'down'}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          </div>
          <input
            id="post-title"
            className={styles.titleInput}
            type="text"
            value={form.title}
            onChange={update('title')}
            placeholder="Title"
          />
        </div>

        {sectionChanged && (
          <p className={styles.moveNote}>
            This post is in {sectionLabel(sourceSection)}. Publish moves it to {sectionLabel(form.section)}.
            {' '}Save Draft keeps the live post in {sectionLabel(sourceSection)} and remembers the move.
          </p>
        )}

        <MetaFold id="meta-top" open={meta.open}>
        {form.section !== 'til' && (
          <label className={styles.field}>
            <span className={styles.label}>Excerpt</span>
            <textarea className={styles.excerptInput} rows={2} value={form.excerpt} onChange={update('excerpt')} />
          </label>
        )}

        {form.section === 'garden' && (
          <label className={styles.field}>
            <span className={styles.label}>Growth stage</span>
            <select className={styles.input} value={form.stage} onChange={update('stage')}>
              <option value="seedling">Seedling</option>
              <option value="budding">Budding</option>
              <option value="evergreen">Evergreen</option>
            </select>
          </label>
        )}

        {form.section === 'reviews' && (
          <div className={styles.row}>
            <label className={styles.field}>
              <span className={styles.label}>Category</span>
              <input className={styles.input} type="text" value={form.category} onChange={update('category')} placeholder="Book, Software, Hardware" />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Rating (0 to 5)</span>
              <input id="meta-rating" className={styles.input} type="number" min="0" max="5" step="0.5" value={form.rating} onChange={update('rating')} />
            </label>
          </div>
        )}
        </MetaFold>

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
              className={tab === 'preview' ? styles.previewTabActive : styles.previewTab}
              onClick={() => setTab('preview')}
              data-preview-tab
            >
              <svg className={styles.previewIcon} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              Live Preview
            </button>
          </div>
          <div className={styles.bodyHeaderRight}>
            <span className={styles.formatNote}>{htmlPost ? 'HTML body' : (form.format === 'text' ? 'Plain text body' : 'Markdown body')}</span>
            {tab === 'write' && (
              <div className={styles.modeToggle} role="group" aria-label="Editor mode">
                <span className={styles.modeWrap} title={richDisabledNote || undefined}>
                  <button
                    type="button"
                    className={richMode ? styles.modeActive : styles.modeButton}
                    aria-pressed={richMode}
                    disabled={htmlPost || richBlocked}
                    title={richDisabledNote || undefined}
                    onClick={() => chooseMode('rich')}
                  >
                    Rich
                  </button>
                </span>
                <button
                  type="button"
                  className={richMode ? styles.modeButton : styles.modeActive}
                  aria-pressed={!richMode}
                  onClick={() => chooseMode('markdown')}
                >
                  Markdown
                </button>
              </div>
            )}
          </div>
        </div>

        {tab === 'write' && modeNote && <p className={styles.modeNote}>{modeNote}</p>}

        {tab === 'write' && richMode ? (
          <RichEditor
            value={form.body}
            disabled={busy}
            spellCheck={writing.spellCheck}
            placeholder="Tell your story..."
            onChange={(body) => setForm((prev) => ({ ...prev, body }))}
          />
        ) : tab === 'write' ? (
          <div className={styles.bodyArea}>
            {!htmlPost && <MarkdownToolbar onAction={applyFormat} disabled={busy} />}
            <textarea
              ref={bodyRef}
              className={styles.bodyInput}
              value={form.body}
              onChange={update('body')}
              onKeyDown={onBodyKeyDown}
              placeholder={htmlPost ? 'HTML content' : 'Tell your story...'}
              spellCheck={!htmlPost && writing.spellCheck}
              aria-label="Post body"
            />
          </div>
        ) : (
          <LivePreview
            form={form}
            readTime={previewReadTime}
            displayDateText={displayDate(form.date)}
            headerImage={form.section === 'findings' ? getFindingBySlug(routeSlug) : null}
          />
        )}

        <MetaFold id="meta-bottom" open={meta.open}>
        {form.section !== 'reviews' && (
          <label className={styles.field}>
            <span className={styles.label}>Tags (comma-separated)</span>
            <input className={styles.input} type="text" value={form.tags} onChange={update('tags')} placeholder="Git, GitHub" />
          </label>
        )}

        {form.section === 'findings' && (
          <div className={styles.row}>
            <NicheField
              niche={form.niche}
              creating={creatingNiche}
              newNiche={newNiche}
              onSelect={selectNiche}
              onNewNiche={setNewNiche}
            />
            <label className={styles.field}>
              <span className={styles.label}>Source</span>
              <input className={styles.input} type="text" value={form.source} onChange={update('source')} placeholder="Newsletter name" />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Source URL</span>
              <input id="meta-source-url" className={styles.input} type="url" value={form.sourceUrl} onChange={update('sourceUrl')} placeholder="https://" />
            </label>
          </div>
        )}
        </MetaFold>

        {status && (
          <div className={status.kind === 'error' ? styles.statusError : styles.status} role="status">
            <p>{status.text}</p>
            {status.figureLoss && (
              <p>
                <button
                  type="button"
                  className={styles.draftButton}
                  disabled={busy}
                  onClick={() => submit(status.figureLoss.draft, true)}
                >
                  {status.figureLoss.draft ? 'Remove pictures and save' : 'Remove pictures and publish'}
                </button>
              </p>
            )}
            {status.kind === 'success' && (
              <p>
                {status.commitUrl && (
                  <>
                    <a href={status.commitUrl} target="_blank" rel="noreferrer">View the commit on GitHub</a>
                    {'. '}
                  </>
                )}
                {status.draft ? (
                  <>It is listed under Drafts in the avatar menu.</>
                ) : (
                  <>
                    Cloudflare Pages rebuilds the site automatically, so it appears on{' '}
                    <Link to={publicPath(status.section, status.slug)}>{publicPath(status.section, status.slug)}</Link> in a minute or two.
                    {status.moved && (
                      <>
                        {' '}Open it again from <Link to={'/edit/' + status.section + '/' + status.slug}>/edit/{status.section}/{status.slug}</Link>.
                      </>
                    )}
                  </>
                )}
              </p>
            )}
          </div>
        )}
      </form>
      {cancel.confirming && <CancelDialog onKeep={cancel.keepEditing} onDiscard={cancel.discard} onSave={saveAndLeave} canSave={!busy || leaving} saving={leaving} restoreFocus={cancel.restoreFocus} />}
    </div>
  );
};

const EditorPage = () => {
  const { slug, section } = useParams();
  const [searchParams] = useSearchParams();
  const requestedVisibility = searchParams.get('visibility') || '';
  const { auth, markSignedOut, markUnconfigured } = useEditorAuth();
  const routeSection = editRouteSection(section);
  const querySection = searchParams.get('section');
  const { writing } = useSiteConfig();
  const initialSection = newPostSection(querySection, readWriteSection(writing.defaultSection), writing.defaultSection);
  const unknownSection = Boolean(section && !SECTION_IDS.includes(section));

  useEffect(() => {
    if (auth !== 'signed-in') document.title = slug ? 'Edit post | Numan Syed' : 'Write | Numan Syed';
  }, [auth, slug]);

  if (unknownSection) {
    return (
      <div className={styles.editorPage}>
        <p className={styles.loading}>Unknown section. Use blog, findings, garden, til, or reviews.</p>
      </div>
    );
  }
  if (auth !== 'signed-in') {
    return <EditorAuthGate auth={auth} title={slug ? 'Edit post' : 'Write a post'} />;
  }
  return (
    <Editor
      key={(section || '') + '/' + (slug || 'new') + '/' + initialSection}
      routeSlug={slug}
      sourceSection={routeSection}
      initialSection={initialSection}
      requestedVisibility={requestedVisibility}
      markSignedOut={markSignedOut}
      markUnconfigured={markUnconfigured}
    />
  );
};

export default EditorPage;
