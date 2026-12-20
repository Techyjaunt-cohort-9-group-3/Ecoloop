import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Keep in sync with DEFAULT_API_URL in src/services/api.js.
const DEFAULT_API_URL = 'https://ecoloop-s7zv.onrender.com/api/v1'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const apiUrl = env.VITE_API_URL || DEFAULT_API_URL
  const apiOrigin = /^https?:\/\//.test(apiUrl) ? new URL(apiUrl).origin : null

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react()],
    // In `vite` dev the app calls /api/... on its own origin and this proxy
    // forwards it to the API, so the browser never makes a cross-origin
    // request and backend CORS settings can't block local development.
    server: apiOrigin
      ? { proxy: { '/api': { target: apiOrigin, changeOrigin: true } } }
      : {},
  }
})
