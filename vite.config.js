import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { buildStories } from './scripts/build-stories.mjs'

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

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), storiesPlugin()],
})
