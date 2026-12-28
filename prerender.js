// Writes the page's content into dist/index.html, so it can be read before any script runs.
/* eslint-env node */
import { readFileSync, writeFileSync } from 'node:fs'

process.env.NODE_ENV = 'production'
const { render } = await import('./node_modules/.prerender/entry-server.js')

const file = 'dist/index.html'
const empty = '<div id="root"></div>'
const html = readFileSync(file, 'utf8')
if (!html.includes(empty)) throw new Error(`${file} has no empty root to fill`)
writeFileSync(file, html.replace(empty, () => `<div id="root">${render()}</div>`))
