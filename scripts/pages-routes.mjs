/* GitHub Pages serves files, not routes. This gives every page of the site a file of its own
   (a copy of index.html in a folder named after the route), so a direct link or a reload on any
   page answers 200. 404.html remains for addresses that do not exist. */
import { cpSync, mkdirSync } from 'node:fs'
import { products } from '../src/lib/products.ts'

const routes = ['hem', 'lampor', ...products.map((p) => `lampor/${p.id}`), 'om-oss', 'support', 'varukorg', 'kassa']
for (const route of routes) {
  mkdirSync(`dist/${route}`, { recursive: true })
  cpSync('dist/index.html', `dist/${route}/index.html`)
}
cpSync('dist/index.html', 'dist/404.html')
console.log(`pages: ${routes.length} routes written`)
