import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const BUILD_ID = Date.now().toString(36)

/**
 * Multi-Page Application (MPA) build config.
 * Adding future co-creation pages (/submit/, /admin/, /tower/) only requires
 * registering their HTML entry under `build.rollupOptions.input`.
 */
export default defineConfig({
  base: process.env.VITE_BASE ?? './',
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        stage: resolve(import.meta.dirname, 'stage/index.html'),
        game: resolve(import.meta.dirname, 'game/index.html'),
        lottery: resolve(import.meta.dirname, 'lottery/index.html'),
        admin: resolve(import.meta.dirname, 'admin/index.html'),
      },
    },
  },
})
