import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

function copyPdfWorker() {
  return {
    name: 'copy-pdf-worker',
    buildStart() {
      const src = resolve(
        __dirname,
        'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
      )
      const destDir = resolve(__dirname, 'public')
      const dest = resolve(destDir, 'pdf.worker.min.mjs')
      if (!existsSync(destDir)) mkdirSync(destDir, { recursive: true })
      if (existsSync(src)) copyFileSync(src, dest)
    },
  }
}

export default defineConfig({
  plugins: [react(), copyPdfWorker()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
