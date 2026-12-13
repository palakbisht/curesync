import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

const pages = ['index', 'dashboard', 'patient', 'doctor', 'beds', 'billing', 'staff', 'checkin', 'display']

// Multi-page app: every HTML file is its own React page, so all the old URLs
// (beds.html, patient.html, ...) keep working. /api and /uploads go to server.js.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p, resolve(import.meta.dirname, p + '.html')])),
    },
  },
})
