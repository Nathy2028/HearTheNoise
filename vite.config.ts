import { existsSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Optional real model: drop it at public/models/headphones.glb and restart the dev server.
    // Checked at build time so the page never requests a file that isn't there.
    __HAS_GLB__: JSON.stringify(existsSync('public/models/headphones.glb')),
  },
})
