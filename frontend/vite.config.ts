import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // The backend (Hono) listens on http://localhost:3100 and serves everything under /api.
    proxy: {
      '/api': 'http://localhost:3100',
    },
  },
})
