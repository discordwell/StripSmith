import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Some picture companies do not always answer a page directly. While the page runs from here,
 * it can go through these paths. The key passes through this machine only.
 */
const via = {
  '/via/openai': { target: 'https://api.openai.com', changeOrigin: true, rewrite: (p: string) => p.replace('/via/openai', '') },
  '/via/google': { target: 'https://generativelanguage.googleapis.com', changeOrigin: true, rewrite: (p: string) => p.replace('/via/google', '') },
}

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 4747, proxy: via },
  preview: { port: 4747, proxy: via },
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
  test: { include: ['tests/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0])
