import { readFileSync } from 'node:fs'
import { alphaTab } from '@coderline/alphatab-vite'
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
      const onDemand = /index\.html$|alphaTab|score-|Bravura|sonivox|\.atex$/
      const files = ['./', ...Object.keys(bundle).filter((file) => !onDemand.test(file))]
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', String(Date.now()))
        .replace("['__FILES__']", JSON.stringify(files))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [svelte(), alphaTab({ assetOutputDir: false }), serviceWorker()],
})
