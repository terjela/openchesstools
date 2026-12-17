import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

// Filer større enn dette (stillingslageret og Stockfish) lagres ikke når service workeren
// installeres, men like etter (src/ramme/sw.js).
const STOR_FIL = 1024 * 1024

/**
 * Skriver dist/sw.js fra src/ramme/sw.js med listen over alle filene i dist og en revisjon for hver.
 * Kjøres etter at alt annet er bygget, så filene fra public/ er med (docs/adr/0011-appen-virker-uten-nett.md).
 */
function serviceWorker(): Plugin {
  let ut = 'dist'
  let base = '/'
  return {
    name: 'service-worker',
    apply: 'build',
    configResolved(config) {
      ut = resolve(config.root, config.build.outDir)
      base = config.base
    },
    closeBundle() {
      const filer = readdirSync(ut, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name))
        // _redirects er regler for Cloudflare, ikke en fil nettstedet serverer.
        .filter((f) => !['sw.js', '_redirects'].includes(relative(ut, f)))
        .sort()
        .map((f) => {
          const innhold = readFileSync(f)
          const sti = relative(ut, f).split('\\').join('/')
          const revisjon = createHash('sha256').update(innhold).digest('hex').slice(0, 12)
          // Cloudflare sender /index.html videre til /, så appen lagres under /.
          return [base + (sti === 'index.html' ? '' : sti), revisjon, innhold.length > STOR_FIL]
        })
      const kilde = readFileSync(resolve(import.meta.dirname, 'src/ramme/sw.js'), 'utf8')
      if (!kilde.includes('self.__FILER')) throw new Error('src/ramme/sw.js mangler self.__FILER')
      writeFileSync(join(ut, 'sw.js'), kilde.replace('self.__FILER', JSON.stringify(filer)))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
})
