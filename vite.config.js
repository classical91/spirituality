import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Component tests (*.test.jsx) run in Vitest with jsdom; the plain *.test.js
  // suites stay on node:test.
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.jsx'],
  },
})
