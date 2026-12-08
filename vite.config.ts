import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'


// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "editor-vendor",
              test: /node_modules[\\/](?:@tiptap[\\/]|prosemirror-[^\\/]+[\\/]|lowlight[\\/]|highlight\.js[\\/])/,
              // Keep the editor graph together: size splitting can put
              // Transaction before its Transform superclass in a chunk cycle.
            },
          ],
        },
      },
    },
  },
})
