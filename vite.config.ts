import { readFileSync } from 'node:fs'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Génère sw.js avec la liste exacte des fichiers construits, pour l'usage hors ligne. */
function serviceWorker(): Plugin {
  return {
    name: 'opentuna-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = ['./', ...Object.keys(bundle).filter((file) => file !== 'index.html')]
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', String(Date.now()))
        .replace("['__FILES__']", JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [svelte(), serviceWorker()],
})
