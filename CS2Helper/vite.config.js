import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cspMeta, headers, hostedHeaders } from './security.config.js'

// Writes the content policy into index.html, the offline worker with its file list, and host settings.
function hardenAndCache() {
  return {
    name: 'cs2-helper-build',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: cspMeta }, injectTo: 'head-prepend' },
    ],
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !/vietnamese/.test(f))
      const list = ['/', '/favicon.svg', '/manifest.webmanifest', '/icon-192.png', ...files.filter((f) => f !== 'index.html').map((f) => `/${f}`)]
      const version = createHash('sha256').update(list.join()).digest('hex').slice(0, 12)
      const worker = readFileSync(new URL('./src/sw.template.js', import.meta.url), 'utf8')
        .replace('__VERSION__', version)
        .replace('__FILES__', JSON.stringify(list))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker })
      const lines = Object.entries(hostedHeaders).map(([k, v]) => `  ${k}: ${v}`).join('\n')
      this.emitFile({ type: 'asset', fileName: '_headers', source: `/*\n${lines}\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n` })
      this.emitFile({ type: 'asset', fileName: '_redirects', source: '/* /index.html 200\n' })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), hardenAndCache()],
  // three.js is its own chunk and only loads once a map model is on screen.
  // Nothing is inlined, so the content policy can stay strict.
  build: { chunkSizeWarningLimit: 700, assetsInlineLimit: 0 },
  // Only this computer can reach the site while it runs locally.
  server: { host: 'localhost' },
  preview: { host: 'localhost', headers },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
})
