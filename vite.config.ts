/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import { readdirSync, rmSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { sentryVitePlugin } from '@sentry/vite-plugin'

// With a Sentry token in the build environment (never a VITE_ variable), source maps are
// uploaded for readable stack traces. They are deleted afterwards even if the upload
// failed, so the site never serves them.
const sentry = process.env.SENTRY_AUTH_TOKEN
  ? sentryVitePlugin({
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      telemetry: false,
    })
  : null

function dropSourceMaps(): Plugin {
  let outDir = 'dist'
  return {
    name: 'brie-drop-source-maps',
    configResolved(config) { outDir = config.build.outDir },
    closeBundle() {
      for (const file of readdirSync(outDir, { recursive: true, encoding: 'utf8' })) {
        if (file.endsWith('.map')) rmSync(`${outDir}/${file}`)
      }
    },
  }
}

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [react(), tailwindcss(), sentry, sentry && dropSourceMaps()],
  build: { sourcemap: sentry ? 'hidden' : false },
  optimizeDeps: { include: ['pdfmake/build/pdfmake', 'pdfmake/build/vfs_fonts'] },
  server: {
    host: '127.0.0.1',
    port: Number(process.env.PORT) || 5199,
    strictPort: true,
    // Playwright traces contain HTML snapshots. Watching generated artifacts
    // would reload every open test page while a user action is in progress.
    watch: { ignored: ['**/.context/**', '**/test-results/**', '**/playwright-report/**'] },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts'],
  },
})
