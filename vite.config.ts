import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: false, // don't ship source maps publicly
    modulePreload: { polyfill: false }, // keeps the page free of inline scripts (strict CSP)
  },
  test: { environment: 'node' },
})
