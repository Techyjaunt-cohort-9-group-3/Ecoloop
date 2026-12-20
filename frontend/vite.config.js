import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Where /api is proxied to in `vite` and `vite preview` unless VITE_API_URL is
// set. Production on Vercel proxies to the same API in vercel.json.
const DEFAULT_API_URL = 'https://ecoloop-s7zv.onrender.com/api/v1'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const apiUrl = env.VITE_API_URL || DEFAULT_API_URL
  const apiProxy = {
    '/api': { target: new URL(apiUrl).origin, changeOrigin: true },
  }

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react()],
    // The app calls /api/... on its own origin (src/services/api.js); these
    // proxies forward it to the API so the browser never makes a
    // cross-origin request.
    server: { proxy: apiProxy },
    preview: { proxy: apiProxy },
  }
})
