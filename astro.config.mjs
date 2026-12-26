import { defineConfig } from 'astro/config'
export default defineConfig({
  site: 'https://mega-dos.github.io',
  output: 'static',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
})
