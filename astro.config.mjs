import { defineConfig } from 'astro/config'
export default defineConfig({
  site: 'https://mega-dos.dev',
  output: 'static',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
})
