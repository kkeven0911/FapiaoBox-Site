import fs from 'node:fs'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import rehypeSlug from 'rehype-slug'

// 指南页的 lastmod 取 frontmatter 里的 updatedAt，让搜索爬虫知道哪几篇改过。
const guidesDir = new URL('./src/content/guides/', import.meta.url)
const guideLastmod = new Map()
for (const file of fs.readdirSync(guidesDir)) {
  if (!file.endsWith('.md')) continue
  const text = fs.readFileSync(new URL(file, guidesDir), 'utf8')
  const match = text.match(/^updatedAt:\s*"?([\d-]+)"?/m)
  if (match) guideLastmod.set(`/guides/${file.replace(/\.md$/, '')}/`, match[1])
}

export default defineConfig({
  site: 'https://fapiaoxiazi.com',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  // 悬浮「在线合并发票」时预取 /merge/，让跨文档过渡几乎立刻开始。
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover',
  },
  integrations: [
    sitemap({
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
