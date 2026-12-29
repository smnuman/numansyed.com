import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import EditorAuthGate, { SignOutButton } from '../../components/EditorAuth/EditorAuthGate';
import { useEditorAuth } from '../../hooks/useEditorAuth';
import styles from './AdminPage.module.css';

const VARIABLES = [
  'GITHUB_TOKEN',
  'GITHUB_OAUTH_CLIENT_ID',
  'GITHUB_OAUTH_CLIENT_SECRET',
  'SESSION_SECRET',
  'VITE_GISCUS_REPO_ID',
  'VITE_GISCUS_CATEGORY',
  'VITE_GISCUS_CATEGORY_ID',
];

const Section = ({ title, children }) => (
  <section className={styles.section}>
    <h2 className={styles.sectionTitle}>{title}</h2>
    {children}
  </section>
);

const ShortcutsSection = ({ signOut }) => (
      <Section title="Quick shortcuts">
        <div className={styles.shortcuts}>
          <Link to="/write" className={styles.primaryButton}>New post</Link>
          <Link to="/drafts" className={styles.button}>Drafts</Link>
          <SignOutButton onSignOut={signOut} />
        </div>
        <ul className={styles.externalLinks}>
          <li><a href="https://github.com/smnuman/numansyed.com" target="_blank" rel="noopener noreferrer">GitHub repo</a></li>
          <li><a href="https://github.com/smnuman/numansyed.com/discussions" target="_blank" rel="noopener noreferrer">GitHub Discussions</a></li>
          <li><a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare Dashboard</a></li>
        </ul>
      </Section>
);

const WritingSection = () => (
      <Section title="How writing and editing work">
        <p className={styles.text}>
          Open <Link to="/write">New post</Link> and pick a <strong>Section</strong> at the top of the editor. You can also
          start straight in one section with a link such as <code>/write?section=garden</code>. The five sections are:
        </p>
        <ul className={styles.list}>
          <li><strong>Blog</strong>: longer articles at <code>/blog</code>.</li>
          <li><strong>Findings</strong>: short finds and notes with extra fields for <strong>Niche</strong>, <strong>Source</strong>, and <strong>Source URL</strong>.</li>
          <li><strong>Garden</strong>: growing notes with a <strong>Growth stage</strong> of Seedling, Budding, or Evergreen.</li>
          <li><strong><code>/til</code> (Today I learned)</strong>: short lessons that use <strong>Tags</strong> to group related entries.</li>
          <li><strong>Reviews</strong>: reviews with a <strong>Category</strong> and a <strong>Rating</strong> from 0 to 5.</li>
        </ul>
        <p className={styles.text}>
          When you are signed in as smnuman, a compose icon (a square with a pen) appears in the header. Hover over it to open a short list of sections in the same order as the menu above, and pick one to start a new post straight in that section. On a touch screen, tapping the icon opens the same list. The list starts with a checkmark beside Today I learned and remembers the last section you picked, either from this list or from the Section dropdown on New post, for the rest of the browser session. Clicking the icon itself opens New post in that remembered section. Signing out clears the memory, so the checkmark goes back to Today I learned. A small pencil icon appears on each Blog post, Finding, Garden note,
          review, and Today I learned entry. Click the pencil to open that item in the editor. Visitors never see the compose icon or the pencil. If you are signed out, use the key icon in the header on a browser you have marked (see below), or go straight to <code>/write</code> or <code>/admin</code> and use <strong>Sign in with GitHub</strong>.
        </p>
      </Section>
);

const SignInSection = () => (
      <Section title="Signing in on your own browsers">
        <ul className={styles.list}>
          <li>
            Bookmark <code>https://numansyed.com/signin</code> on each Mac. Opening it marks that browser as yours and
            starts <strong>Sign in with GitHub</strong>, then brings you back to the home page.
          </li>
          <li>
            From then on that browser shows a small key icon beside the theme toggle while you are signed out. Click it
            to sign in and come back to the page you were on. When you are signed in it becomes a person icon with a
            green dot that opens this guide. Visitors never see either icon.
          </li>
          <li>
            The mark is a plain cookie, <code>ns_owner_device</code>, that lasts a year. It only decides whether the
            icon shows; the editor still needs your smnuman GitHub sign-in. To remove it from a browser, open
            <code> /signin?forget=1</code>. Clearing the browser&apos;s cookies removes it too.
          </li>
        </ul>
      </Section>
);

const SourceDatesSection = () => (
      <Section title="Findings source dates">
        <p className={styles.text}>
          Each Findings source shows the email&apos;s date and time in the sender&apos;s own time, read from the
          email&apos;s <code>Date:</code> header. When drafting, copy that header&apos;s time with its offset into the
          source entry, in quotes, for example <code>date: "2026-12-25T17:45:00-05:00"</code>, or paste the header
          itself, <code>date: "Thu, 25 Dec 2026 17:45:00 -0500"</code>. Add <code>zone: EST</code> only when the
          header names the zone, such as a trailing <code>(EST)</code>; otherwise the label is <code>UTC−5</code>
          style, or <code>UTC</code> for <code>+0000</code>. A time with no offset is shown as UTC, and an older plain
          date such as <code>2026-12-18</code> shows the day only.
        </p>
      </Section>
);

const DraftsSection = () => (
      <Section title="Save Draft and Publish">
        <ul className={styles.list}>
          <li>
            <strong>New post, then Save Draft:</strong> the post is saved privately with <code>draft: true</code>. Visitors
            cannot see it, and it shows up on the <Link to="/drafts">Drafts</Link> page.
          </li>
          <li>
            <strong>Live post, then Save Draft:</strong> the published post stays exactly as it is for visitors. Your
            work in progress is saved privately in the section&apos;s <code>.drafts/</code> folder. It loads again the next
            time you open Edit or <Link to="/drafts">Drafts</Link>, marked <em>Draft edit (live post unchanged)</em>.
          </li>
          <li>
            <strong>Publish:</strong> the live post is updated, which takes about 20 to 40 seconds while Cloudflare Pages
            rebuilds the site. Any temporary <code>.drafts/</code> copy is deleted automatically.
          </li>
        </ul>
      </Section>
);

const VisibilitySection = () => (
      <Section title="Public, unlisted, and private posts">
        <ul className={styles.list}>
          <li>
            <strong>Public</strong> is the default. A post with no <code>visibility:</code> line, or with a value the
            site does not recognise, is public.
          </li>
          <li>
            <strong>Unlisted</strong> (<code>visibility: unlisted</code>): the post opens from its direct link but is
            left out of the home page, section lists, search, and tag or niche filters, and search engines are asked
            not to index it.
          </li>
          <li>
            <strong>Private</strong> (<code>visibility: private</code>): the live site does not build the post at all.
            It appears only on Cloudflare Pages preview deploys, where anyone holding the preview link can open it. On
            the live site, sign in and open <code>/edit/&lt;section&gt;/&lt;slug&gt;</code> to read or edit it.
          </li>
          <li>
            <strong>To make a post public:</strong> open it in the editor, set <strong>Visibility</strong> to Public,
            and click <strong>Publish</strong>. Or change the line to <code>visibility: public</code> (or delete it)
            in the Markdown file and commit to <code>main</code>.
          </li>
        </ul>
      </Section>
);

const MovingSection = () => (
      <Section title="Moving a post to another section">
        <p className={styles.text}>
          If a post ended up in the wrong section, open it with the pencil icon, change the <strong>Section</strong> dropdown,
          and click <strong>Publish</strong>. The file moves to the new section and the old copy is removed, so there are no
          duplicates. If you change the section and click <strong>Save Draft</strong> instead, the live post stays where it is
          and the new section is remembered in the private draft.
        </p>
      </Section>
);

const EditorTipsSection = () => (
      <Section title="Editor tips and shortcuts">
        <ul className={styles.list}>
          <li>
            Highlight some text to open the floating formatting menu: Bold (<kbd>Cmd</kbd>+<kbd>B</kbd> or <kbd>Ctrl</kbd>+<kbd>B</kbd>),
            Italic (<kbd>Cmd</kbd>+<kbd>I</kbd> or <kbd>Ctrl</kbd>+<kbd>I</kbd>), H2, H3, Link (<kbd>Cmd</kbd>+<kbd>K</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd>),
            Quote, and Inline code.
          </li>
          <li>
            Click the <strong>+</strong> button on a blank line to insert a heading, bullet list, numbered list, quote,
            code block, divider, or image.
          </li>
          <li>
            Use the <strong>Rich / Markdown</strong> toggle in the corner of the body area to switch modes at any time.
            Switching keeps your content as it is. In Markdown mode the formatting toolbar sits above the text.
          </li>
          <li>
            Older posts written in HTML open in Markdown mode, so their raw HTML stays intact.
          </li>
          <li>
            Switch to the <strong>Live Preview</strong> tab to see how the post will look on the site.
          </li>
        </ul>
      </Section>
);

const MaintenanceSection = () => (
      <Section title="Maintenance and secrets">
        <p className={styles.text}>
          The site needs these seven variables under <strong>Cloudflare Pages, Settings, Variables and secrets</strong> for
          Production:
        </p>
        <ul className={styles.variables}>
          {VARIABLES.map((name) => <li key={name}><code>{name}</code></li>)}
        </ul>
        <ul className={styles.list}>
          <li>
            <code>GITHUB_TOKEN</code> is a fine-grained GitHub personal access token, and it has an expiration date. If
            saving starts failing with sign-in or permission errors months from now, create a new token on GitHub with
            <strong> Contents: Read and write</strong> on <code>smnuman/numansyed.com</code>, then update <code>GITHUB_TOKEN</code> in Cloudflare Pages.
          </li>
          <li>
            After you change any Cloudflare Pages variable, redeploy so the new value takes effect: go to
            <strong> Deployments, All deployments</strong>, open the <strong>...</strong> menu on the top Production row, and choose
            <strong> Retry deployment</strong>.
          </li>
          <li>
            <strong>Reader comments (Giscus):</strong> comments are stored and moderated in GitHub Discussions under the
            <strong> General</strong> category.
          </li>
        </ul>
      </Section>
);

const StyleSection = () => (
      <Section title="Style reminder">
        <p className={styles.text}>
          Keep <code>/til</code> abbreviated only as the menu title. Everywhere else in posts, stories, and excerpts, write
          &quot;Today I learned&quot;.
        </p>
      </Section>
);

const AdminGuide = ({ signOut }) => {
  useEffect(() => {
    document.title = 'Admin | Numan Syed';
  }, []);

  return (
    <div className={styles.adminPage}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.heading}>Admin</h1>
          <p className={styles.intro}>
            Your private hub for writing, editing, and looking after numansyed.com. Only you can see this page.
          </p>
        </header>

        <ShortcutsSection signOut={signOut} />
        <WritingSection />
        <SignInSection />
        <DraftsSection />
        <VisibilitySection />
        <SourceDatesSection />
        <MovingSection />
        <EditorTipsSection />
        <MaintenanceSection />
        <StyleSection />
      </div>
    </div>
  );
};

const AdminPage = () => {
  const { auth, signOut } = useEditorAuth();

  if (auth !== 'signed-in') {
    return <EditorAuthGate auth={auth} title="Admin" />;
  }
  return <AdminGuide signOut={signOut} />;
};

export default AdminPage;
