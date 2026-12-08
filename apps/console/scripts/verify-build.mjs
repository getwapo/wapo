// Fails the build when the server bundle links a hashed stylesheet the client
// build did not emit. Stylesheets imported with `?url` are compiled once per
// Vite environment, so any difference between them (e.g. Tailwind scanning
// other files) would ship a console without styles.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../dist/', import.meta.url).pathname
const missing = new Set()

function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)

    if (entry.isDirectory()) {
      scan(path)
    } else if (entry.name.endsWith('.mjs')) {
      for (const [asset] of readFileSync(path, 'utf8').matchAll(
        /\/assets\/[\w.-]+\.css/g,
      )) {
        if (!existsSync(join(root, 'public', asset))) {
          missing.add(asset)
        }
      }
    }
  }
}

scan(join(root, 'server'))

if (missing.size) {
  console.error(
    `Server bundle links stylesheets missing from dist/public:\n${[...missing].join('\n')}`,
  )
  process.exit(1)
}

console.log('verify-build: every linked stylesheet exists')
