import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/**
 * On the pages that open with a 3D view (the start page and the product pages), the 3D code is asked
 * for straight from the HTML, beside the app itself, not after it. Other pages never ask for it.
 */
function preload3d(): Plugin {
  return {
    name: 'lagsol-preload-3d',
    transformIndexHtml(html, ctx) {
      if (!ctx.bundle) return html
      const files = Object.values(ctx.bundle)
        .filter((c) => c.type === 'chunk' && (c.name === 'three' || c.name === 'stages'))
        .map((c) => c.fileName)
      if (!files.length) return html
      const code = `(function(){var b=${JSON.stringify(process.env.BASE_PATH ?? '/')},p=location.pathname;if(p.indexOf(b)===0)p='/'+p.slice(b.length);if(p==='/'||/^\\/hem\\/?$/.test(p)||/^\\/lampor\\/[a-z]+\\/?$/.test(p)){${JSON.stringify(files)}.forEach(function(f){var l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href=b+f;document.head.appendChild(l)})}})()`
      return html.replace('</title>', `</title>\n    <script>${code}</script>`)
    },
  }
}

// BASE_PATH is "/" for Vercel or a custom domain and "/<repo>/" for GitHub Pages.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss(), preload3d()],
  build: {
    chunkSizeWarningLimit: 1400,
    rolldownOptions: {
      output: {
        // React is kept apart from the 3D code, so pages without 3D never download three.js.
        // The React group has the higher priority; otherwise the 3D group would take React with it as a dependency.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 20 },
            { name: 'three', test: /node_modules[\\/](three|@react-three|postprocessing|n8ao|zustand|its-fine|suspend-react|react-use-measure|maath)[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
})
