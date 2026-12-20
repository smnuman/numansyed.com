import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { buildStories } from './scripts/build-stories.mjs'
import { buildBlog } from './scripts/build-blog.mjs'

function storiesPlugin() {
  return {
    name: 'build-stories',
    buildStart() {
      buildStories()
    },
    configureServer(server) {
      buildStories()
      server.watcher.add('content/stories')
      server.watcher.on('all', (_event, file) => {
        if (file.replaceAll('\\', '/').includes('content/stories')) {
          buildStories()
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
  plugins: [react(), storiesPlugin(), blogPlugin()],
})
