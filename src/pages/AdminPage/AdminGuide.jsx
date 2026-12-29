import React from 'react';
import { Link } from 'react-router-dom';
import { SignOutButton } from '../../components/EditorAuth/EditorAuthGate';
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
      <Link to="/write">New post</Link> opens the editor with a <strong>Section</strong> picker at the top. A link such
      as <code>/write?section=garden</code> starts straight in one section. The five sections are:
    </p>
    <ul className={styles.list}>
      <li><strong>Blog</strong>: longer articles at <code>/blog</code>.</li>
      <li><strong>Findings</strong>: short finds and notes with extra fields for <strong>Niche</strong>, <strong>Source</strong>, and <strong>Source URL</strong>.</li>
      <li><strong>Garden</strong>: growing notes with a <strong>Growth stage</strong> of Seedling, Budding, or Evergreen.</li>
      <li><strong><code>/til</code> (Today I learned)</strong>: short lessons that use <strong>Tags</strong> to group related entries.</li>
      <li><strong>Reviews</strong>: reviews with a <strong>Category</strong> and a <strong>Rating</strong> from 0 to 5.</li>
    </ul>
    <p className={styles.text}>
      When signed in as smnuman, the avatar in the header carries a small green dot and opens the owner menu: New post,
      a list of sections to write in, Edit profile, Drafts, Admin, Post Review, About, and Sign out. New post opens in the section
      picked last in this browser session, or else the <strong>Default section for new posts</strong> from Settings.
      Signing out clears the remembered pick. A small pencil icon appears on each Blog post, Finding, Garden note,
      review, and Today I learned entry and opens that item in the editor. Visitors never see the menu or the pencil.
    </p>
  </Section>
);

const SignInSection = () => (
  <Section title="Signing in on owner browsers">
    <ul className={styles.list}>
      <li>
        Bookmark <code>https://numansyed.com/signin</code> on each Mac. Opening it marks that browser as an owner
        browser and starts <strong>Sign in with GitHub</strong>, then returns to the home page.
      </li>
      <li>
        On a marked browser that is signed out, the avatar opens a small menu with About and <strong>Sign in with
        GitHub</strong>, which returns to the current page. Signed in, the avatar shows a green dot and opens the full
        owner menu. On other browsers the avatar simply links to About.
      </li>
      <li>
        The mark is a plain cookie, <code>ns_owner_device</code>, that lasts a year. It only decides whether the
        sign-in entry shows; the editor still needs the smnuman GitHub sign-in. Opening <code>/signin?forget=1</code>
        removes it from a browser, and so does clearing the browser&apos;s cookies.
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
      date such as <code>2026-12-18</code> shows the day only. Settings can switch the dates to day only or hide them.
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
        <strong>Live post, then Save Draft:</strong> the published post stays exactly as it is for visitors. The work
        in progress is saved privately in the section&apos;s <code>.drafts/</code> folder. It loads again on the next
        Edit or from <Link to="/drafts">Drafts</Link>, marked <em>Draft edit (live post unchanged)</em>.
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
        <strong>Public</strong> is the usual default. A post with no <code>visibility:</code> line, or with a value the
        site does not recognise, is public. New posts start with the <strong>Default visibility</strong> from Settings.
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
        <strong>To make a post public:</strong> use Publish in the <strong>Post Review</strong> tab, or open the post
        in the editor, set <strong>Visibility</strong> to Public, and click <strong>Publish</strong>. Changing the line
        to <code>visibility: public</code> (or deleting it) in the Markdown file on <code>main</code> works too.
      </li>
    </ul>
  </Section>
);

const MovingSection = () => (
  <Section title="Moving a post to another section">
    <p className={styles.text}>
      To move a post that ended up in the wrong section, open it with the pencil icon, change the <strong>Section</strong>
      dropdown, and click <strong>Publish</strong>. The file moves to the new section and the old copy is removed, so
      there are no duplicates. With <strong>Save Draft</strong> instead, the live post stays where it is and the new
      section is remembered in the private draft.
    </p>
  </Section>
);

const EditorTipsSection = () => (
  <Section title="Editor tips and shortcuts">
    <ul className={styles.list}>
      <li>
        Highlighting text opens the floating formatting menu: Bold (<kbd>Cmd</kbd>+<kbd>B</kbd> or <kbd>Ctrl</kbd>+<kbd>B</kbd>),
        Italic (<kbd>Cmd</kbd>+<kbd>I</kbd> or <kbd>Ctrl</kbd>+<kbd>I</kbd>), H2, H3, Link (<kbd>Cmd</kbd>+<kbd>K</kbd> or <kbd>Ctrl</kbd>+<kbd>K</kbd>),
        Quote, and Inline code.
      </li>
      <li>
        The <strong>+</strong> button on a blank line inserts a heading, bullet list, numbered list, quote, code block,
        divider, or image.
      </li>
      <li>
        The <strong>Rich / Markdown</strong> toggle in the corner of the body area switches modes at any time and keeps
        the content as it is. In Markdown mode the formatting toolbar sits above the text.
      </li>
      <li>Older posts written in HTML open in Markdown mode, so their raw HTML stays intact.</li>
      <li>The <strong>Live Preview</strong> tab shows how the post will look on the site.</li>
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
        saving starts failing with sign-in or permission errors, create a new token on GitHub with
        <strong> Contents: Read and write</strong> on <code>smnuman/numansyed.com</code>, then update <code>GITHUB_TOKEN</code> in Cloudflare Pages.
      </li>
      <li>
        A changed Cloudflare Pages variable takes effect after a redeploy: <strong>Deployments, All deployments</strong>,
        the <strong>...</strong> menu on the top Production row, then <strong>Retry deployment</strong>.
      </li>
      <li>
        <strong>Reader comments (Giscus):</strong> comments are stored and moderated in GitHub Discussions under the
        <strong> General</strong> category. Each section has its own Comments switch in Settings.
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

const GUIDE_SECTIONS = {
  shortcuts: ShortcutsSection,
  writing: WritingSection,
  'signing-in': SignInSection,
  publish: DraftsSection,
  visibility: VisibilitySection,
  'source-dates': SourceDatesSection,
  moving: MovingSection,
  'editor-tips': EditorTipsSection,
  maintenance: MaintenanceSection,
  style: StyleSection,
};

const AdminGuide = ({ part = 'shortcuts', signOut }) => {
  const Selected = GUIDE_SECTIONS[part] || ShortcutsSection;
  return (
    <div className={styles.guideCard} data-admin-guide={part}>
      <Selected signOut={signOut} />
    </div>
  );
};

export default AdminGuide;
