import fs from 'node:fs'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import rehypeSlug from 'rehype-slug'

// 指南页的 lastmod 取 frontmatter 里的 updatedAt，让搜索爬虫知道哪几篇改过。
// 内容按语言分目录：zh-cn/ 走 /guides/，en/ 走 /en/guides/。
const guidesDir = new URL('./src/content/guides/', import.meta.url)
const guideLastmod = new Map()
for (const localeDir of ['zh-cn', 'en']) {
  const dir = new URL(`${localeDir}/`, guidesDir)
  if (!fs.existsSync(dir)) continue
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.md')) continue
    const text = fs.readFileSync(new URL(file, dir), 'utf8')
    const match = text.match(/^updatedAt:\s*"?([\d-]+)"?/m)
    if (!match) continue
    const slug = file.replace(/\.md$/, '')
    guideLastmod.set(localeDir === 'en' ? `/en/guides/${slug}/` : `/guides/${slug}/`, match[1])
  }
}

export default defineConfig({
  site: 'https://fapiaoxiazi.com',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'zh-CN',
        locales: {
          'zh-CN': 'zh-CN',
          en: 'en',
        },
      },
      serialize(item) {
        const lastmod = guideLastmod.get(new URL(item.url).pathname)
        if (lastmod) item.lastmod = lastmod
        return item
      },
    }),
  ],
  markdown: {
    rehypePlugins: [rehypeSlug],
  },
})