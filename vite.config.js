import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { buildFindings } from './scripts/build-findings.mjs'
import { buildBlog } from './scripts/build-blog.mjs'
import { buildGarden } from './scripts/build-garden.mjs'
import { buildTil } from './scripts/build-til.mjs'
import { buildReviews } from './scripts/build-reviews.mjs'
import { noindexHeadersPlugin } from './scripts/noindex-headers.mjs'
import { siteHeadPlugin } from './scripts/site-head.mjs'
import { sitemapPlugin } from './scripts/sitemap.mjs'

function contentPlugin(name, dir, build) {
  return {
    name,
    buildStart() {
      build()
    },
    configureServer(server) {
      build()
      server.watcher.add(dir)
      server.watcher.on('all', (_event, file) => {
        if (file.replaceAll('\\', '/').includes(dir)) {
          build()
        }
      })
    },
  }
}

function findingsPlugin() {
  return {
    name: 'build-findings',
    buildStart() {
      buildFindings()
    },
    configureServer(server) {
      buildFindings()
      server.watcher.add('content/findings')
      server.watcher.on('all', (_event, file) => {
        if (file.replaceAll('\\', '/').includes('content/findings')) {
          buildFindings()
        }
      })
    },
  }
}

function blogPlugin() {
  return {
    name: 'build-blog',
    buildStart() {
      buildBlog()
    },
    configureServer(server) {
      buildBlog()
      server.watcher.add('content/blog')
      server.watcher.on('all', (_event, file) => {
        if (file.replaceAll('\\', '/').includes('content/blog')) {
          buildBlog()
        }
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    findingsPlugin(),
    blogPlugin(),
    contentPlugin('build-garden', 'content/garden', buildGarden),
    contentPlugin('build-til', 'content/til', buildTil),
    contentPlugin('build-reviews', 'content/reviews', buildReviews),
    noindexHeadersPlugin('src/generated'),
    sitemapPlugin('src/generated'),
    siteHeadPlugin(),
  ],
})
