# numansyed.com

A personal blog and portfolio website inspired by Medium.com's clean, minimalist design aesthetics.

## Features

- Medium-inspired reading experience with clean typography
- Dark/Light theme support
- Blog posts with reading time estimates
- **Digital Garden** — evolving notes with maturity stages (seedling/budding/evergreen), connected notes, and topic filtering
- **Findings** — Git-backed newsletter digests published from Markdown in `content/findings/`
- **Today I Learned (TIL)** — bite-sized daily learning entries with inline code rendering and topic filtering
- Fuzzy search across titles, excerpts, content, and tags
- Clickable topic tags with filtering across all sections
- Responsive design for all devices
- Author bio sections

## Tech Stack

- **Frontend**: React 18 + Vite
- **Routing**: React Router DOM
- **Styling**: CSS Modules
- **Fonts**: Source Serif 4 (headings), Inter (UI)
- **Deployment**: GitHub Pages / Cloudflare Pages

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

### Build

```bash
pnpm build
```

### Preview Production Build

```bash
pnpm preview
```

## Project Structure

```
content/
└── findings/                # Markdown newsletter digests (YYYY/YYYY-MM-DD-slug.md)
scripts/
└── build-findings.mjs       # Parses findings into src/generated/findings.json
src/
├── components/
│   └── Layout/
│       ├── Header.jsx
│       └── Footer.jsx
├── data/
│   ├── blogPosts.js
│   ├── gardenNotes.js
│   ├── findings.js
│   └── tilEntries.js
├── generated/               # Build output (gitignored)
├── pages/
│   ├── HomePage/
│   ├── BlogPage/
│   ├── BlogPostPage/
│   ├── GardenPage/
│   ├── GardenNotePage/
│   ├── FindingsPage/
│   ├── FindingDetailPage/
│   ├── TILPage/
│   ├── ReviewsPage/
│   ├── AboutPage/
│   └── NotFoundPage/
├── App.jsx
├── main.jsx
└── index.css
```

## Publishing a Finding

Add a Markdown file at `content/findings/YYYY/YYYY-MM-DD-slug.md` with YAML front matter:

```yaml
---
title: Example digest
date: 2026-12-19
slug: example-digest
niche: AI & Tech
tags:
  - models
excerpt: Optional short summary.
sources:
  - newsletter: Example Weekly
    subject: Issue 12
    gmail_message_id: optional-id
    gmail_thread_id: optional-thread
    url: https://example.com
---
```

Required fields are `title`, `date`, and `niche`. `slug` falls back to the filename slug when omitted. `pnpm dev` and `pnpm build` regenerate `src/generated/findings.json` automatically.

## Screenshots

### Homepage
![Homepage](./screenshots/homepage.png)

### Blog Page
![Blog](./screenshots/blog.png)

### Blog Post
![Blog Post](./screenshots/blog-post.png)

## Deployment

The site automatically deploys to [numansyed.com](https://numansyed.com) when changes are pushed to the `main` branch.

### Manual Deployment

```bash
npm run build
# Deploy the dist/ folder to GitHub Pages or Cloudflare Pages
```

## Revert Branch

A revert branch `pre-medium-style-redesign` exists for rolling back the Medium-style redesign if needed.

## Changelog

### 2026-12-20 — Findings
- Renamed the newsletter-digest section from Stories to Findings (`/findings` and `/findings/:slug`)
- Old `/stories` links redirect to `/findings`, and `/stories/welcome-to-stories` redirects to `/findings/welcome-to-findings`
- Markdown files now live in `content/findings/` and compile to `src/generated/findings.json`

### 2026-12-19 — Stories
- Added Git-backed Stories section (`/stories`) for newsletter digests
- Markdown files in `content/stories/` compile to `/stories` and `/stories/:slug`
- Niche filters, source lists, and a starter welcome story

### 2026-03-12 — Digital Garden & TIL
- Added Digital Garden section (`/garden`) with card grid, maturity status badges, and dual filtering (status + topic)
- Added Garden Note detail pages (`/garden/:slug`) with connected notes, maturity indicators, and reading layout
- Added Today I Learned section (`/til`) with reverse-chronological entries, inline code rendering, and topic filtering
- Updated homepage with "From the Garden" and "Recently Learned" preview sections
- Updated header and footer navigation with new section links

### 2026-02 — Search & Tags
- Inline expandable fuzzy search in header (PR #6, #7)
- Clickable tags across all pages with topic filtering via `/blog?topic=X`
- Search covers titles, excerpts, content, and tags

### 2026-02 — Medium-Style Redesign
- Complete visual redesign inspired by Medium.com (PR #5)
- Two-tone "Numan Syed" logo, hero section, post cards
- Blog page with sidebar (popular posts, topic discovery)
- Blog post page with author block, reading time, author card
- Rich footer with section links
- Dark/Light theme with CSS custom properties

## Remaining Work

See [PENDING-UPDATES.md](./PENDING-UPDATES.md) for a list of incomplete features and known issues.

## License

MIT
