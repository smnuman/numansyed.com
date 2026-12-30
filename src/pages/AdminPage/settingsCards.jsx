import React from 'react';
import { CONFIG_SECTIONS } from '../../config/siteConfigSchema';
import { SECTIONS, VISIBILITY_OPTIONS, sectionLabel } from '../EditorPage/editorSections';
import { Card, ComingLater, SelectField, TextField, Toggle } from './adminControls';
import styles from './AdminPanel.module.css';

const SECTION_OPTIONS = SECTIONS.filter((section) => CONFIG_SECTIONS.includes(section.id)).map(({ id, label }) => ({ id, label }));
const EDITOR_OPTIONS = [{ id: 'rich', label: 'Rich' }, { id: 'markdown', label: 'Markdown' }];
const DATE_OPTIONS = [{ id: 'datetime', label: 'Date and time' }, { id: 'date', label: 'Date only' }, { id: 'hidden', label: 'Hidden' }];
const TYPE_OPTIONS = [{ id: 'newsletter', label: 'Newsletter (NL)' }, { id: 'course', label: 'Course (C)' }, { id: 'subscription', label: 'Subscription (S)' }];
const HOME_ROWS = [
  { id: 'blog', label: 'Latest Stories (Blog)' },
  { id: 'garden', label: 'From the Garden' },
  { id: 'til', label: 'Recently Learned (Today I learned)' },
];

export const WritingCard = ({ config, set }) => (
  <Card title="Writing defaults">
    <SelectField
      label="Default section for new posts"
      name="writing.defaultSection"
      value={config.writing.defaultSection}
      options={SECTION_OPTIONS}
      onChange={(value) => set(['writing', 'defaultSection'], value)}
      hint="Used by New post and by /write with no section. A section picked earlier in the same browser session still wins until sign-out or the tab closes."
    />
    <SelectField label="Default visibility for new posts" name="writing.defaultVisibility" value={config.writing.defaultVisibility} options={VISIBILITY_OPTIONS} onChange={(value) => set(['writing', 'defaultVisibility'], value)} />
    <SelectField label="Default editor mode" name="writing.editorMode" value={config.writing.editorMode} options={EDITOR_OPTIONS} onChange={(value) => set(['writing', 'editorMode'], value)} hint="For new posts. Existing posts open in the mode that suits their format." />
    <Toggle label="Spell check in the editor" name="writing.spellCheck" checked={config.writing.spellCheck} onChange={(value) => set(['writing', 'spellCheck'], value)} />
    <ComingLater>Autosave while writing</ComingLater>
  </Card>
);

function move(order, index, step) {
  const next = [...order];
  const target = index + step;
  if (target < 0 || target >= next.length) return order;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export const SectionsCard = ({ config, set }) => {
  const { order, enabled, comments } = config.sections;
  return (
    <Card title="Sections" hint="Order sets the menu, footer and New post list. A hidden section leaves the menu, footer, home page and New post list; direct links keep working. Comments are set per section and use Giscus.">
      {order.map((id, index) => (
        <div key={id} className={styles.sectionRow} data-section-row={id}>
          <span className={styles.orderButtons}>
            <button type="button" className={styles.iconButton} aria-label={'Move ' + sectionLabel(id) + ' up'} disabled={index === 0} onClick={() => set(['sections', 'order'], move(order, index, -1))}>&uarr;</button>
            <button type="button" className={styles.iconButton} aria-label={'Move ' + sectionLabel(id) + ' down'} disabled={index === order.length - 1} onClick={() => set(['sections', 'order'], move(order, index, 1))}>&darr;</button>
          </span>
          <span className={styles.sectionName}>{sectionLabel(id)}</span>
          <span className={styles.rowToggles}>
            <label className={styles.inlineToggle}>
              <input type="checkbox" role="switch" className={styles.switch} checked={enabled[id]} onChange={(e) => set(['sections', 'enabled', id], e.target.checked)} data-setting={'sections.enabled.' + id} />
              <span>Shown</span>
            </label>
            <label className={styles.inlineToggle}>
              <input type="checkbox" role="switch" className={styles.switch} checked={comments[id]} onChange={(e) => set(['sections', 'comments', id], e.target.checked)} data-setting={'sections.comments.' + id} />
              <span>Comments</span>
            </label>
          </span>
        </div>
      ))}
    </Card>
  );
};

export const DisplayCard = ({ config, set }) => (
  <Card title="Home page and display">
    {HOME_ROWS.map((row) => (
      <Toggle key={row.id} label={'Home: ' + row.label} name={'display.home.' + row.id} checked={config.display.home[row.id]} onChange={(value) => set(['display', 'home', row.id], value)} />
    ))}
    <Toggle label="Show reading time" name="display.readingTime" checked={config.display.readingTime} onChange={(value) => set(['display', 'readingTime'], value)} hint="Worked out from each post's text at about 200 words a minute. Shown on Blog, Findings, Garden and Reviews posts and lists, the home page and search results." />
  </Card>
);

export const FindingsCard = ({ config, set }) => (
  <Card title="Findings sources">
    <Toggle label="Show source type tags" name="findings.showSourceType" checked={config.findings.showSourceType} onChange={(value) => set(['findings', 'showSourceType'], value)} hint="The short NL, C or S tag beside each source." />
    <SelectField label="Source date" name="findings.sourceDate" value={config.findings.sourceDate} options={DATE_OPTIONS} onChange={(value) => set(['findings', 'sourceDate'], value)} />
    <SelectField label="Default source type" name="findings.defaultSourceType" value={config.findings.defaultSourceType} options={TYPE_OPTIONS} onChange={(value) => set(['findings', 'defaultSourceType'], value)} hint="Used when a source has no type of its own." />
  </Card>
);

export const ProfileCard = ({ config, set }) => {
  const { site } = config;
  const field = (key) => (value) => set(['site', key], value);
  const social = (key) => (value) => set(['site', 'social', key], value);
  return (
    <Card title="Profile" hint="Personal details shown on the site: name, tagline, bio, photo and social links. Used on the About page, the home page, the header, the footer and Blog author details.">
      <TextField label="Name" name="site.title" value={site.title} onChange={field('title')} hint="Header logo, home page heading, footer brand and avatar letter." />
      <TextField label="Tagline" name="site.tagline" value={site.tagline} onChange={field('tagline')} hint="Shown in the footer." />
      <TextField label="Bio" name="site.intro" value={site.intro} onChange={field('intro')} multiline hint="Home page intro, About page intro and the author card under Blog posts." />
      <TextField label="Avatar image" name="site.avatarUrl" value={site.avatarUrl} onChange={field('avatarUrl')} placeholder="https://... or /avatar.jpg" hint="Leave empty to show the first letter of the name." />
      <TextField label="GitHub link" name="site.social.github" value={site.social.github} onChange={social('github')} hint="Leave a link empty to hide it from the footer." />
      <TextField label="LinkedIn link" name="site.social.linkedin" value={site.social.linkedin} onChange={social('linkedin')} />
      <TextField label="Email" name="site.social.email" value={site.social.email} onChange={social('email')} />
    </Card>
  );
};

export const SiteInfoCard = ({ config, set }) => {
  const info = config.siteInfo;
  const field = (key) => (value) => set(['siteInfo', key], value);
  return (
    <Card title="Site info" hint="Settings for the website itself. They are written into the site when it rebuilds, about a minute after saving.">
      <TextField label="Site title" name="siteInfo.title" value={info.title} onChange={field('title')} hint="Browser tab title and the title shown when a page is shared." />
      <TextField label="Meta description" name="siteInfo.description" value={info.description} onChange={field('description')} multiline hint="Short summary for search results and link previews. Leave empty to omit it." />
      <TextField label="Default share image" name="siteInfo.shareImage" value={info.shareImage} onChange={field('shareImage')} placeholder="https://... or /images/share.png" hint="Image shown when a link to the site is shared (og:image). A site path is turned into a full https://numansyed.com link. Leave empty for no image." />
      <TextField label="Favicon" name="siteInfo.favicon" value={info.favicon} onChange={field('favicon')} placeholder="/favicon.svg" hint="Small icon in the browser tab. A site path or an https:// link to an SVG, PNG or ICO file. Leave empty to use /favicon.svg." />
      <TextField label="Footer copyright line" name="siteInfo.copyright" value={info.copyright} onChange={field('copyright')} placeholder={'\u00a9 {year} ' + config.site.title + ' \u00b7 All rights reserved'} hint="Full copyright line in the footer, including the © sign if wanted. {year} is replaced with the current year. Leave empty to keep the current line." />
      <TextField label="Site language" name="siteInfo.language" value={info.language} onChange={field('language')} placeholder="en" hint="Language code written on the page for browsers and search engines, such as en or bn." />
      <ComingLater>RSS feed on or off: the site has no RSS feed yet.</ComingLater>
      <ComingLater>Time zone: no site-wide time zone is used yet. Findings source dates keep the sender's own time zone.</ComingLater>
    </Card>
  );
};

export const LaterCard = () => (
  <Card title="Coming later">
    <ComingLater>Scheduled posts: a list of posts set to go public at a later time, once scheduling exists.</ComingLater>
  </Card>
);
