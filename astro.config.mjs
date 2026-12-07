import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import rehypeSlug from 'rehype-slug'

export default defineConfig({
  site: 'https://fapiaobox.download',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [sitemap()],
  markdown: {
    rehypePlugins: [rehypeSlug],
  },
})
