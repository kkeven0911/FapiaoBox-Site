import fs from 'node:fs'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import cloudflare from '@astrojs/cloudflare'
import starlight from '@astrojs/starlight'
import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import rehypeSlug from 'rehype-slug'
import { getStarlightFallbackPaths } from './scripts/fallback-routes.mjs'

const starlightFallbackPaths = new Set(getStarlightFallbackPaths())

// 指南页的 lastmod 取 frontmatter 里的 updatedAt，让搜索爬虫知道哪几篇改过。
// 内容按语言分目录：guides/ 走 /guides/，en/guides/ 走 /en/guides/。
const guidesDir = new URL('./src/content/docs/', import.meta.url)
const guideLastmod = new Map()
for (const { dir, prefix } of [
  { dir: 'guides', prefix: '/guides/' },
  { dir: 'en/guides', prefix: '/en/guides/' },
]) {
  const target = new URL(`${dir}/`, guidesDir)
  if (!fs.existsSync(target)) continue
  for (const file of fs.readdirSync(target)) {
    if (!file.endsWith('.md')) continue
    const text = fs.readFileSync(new URL(file, target), 'utf8')
    const match = text.match(/^updatedAt:\s*"?([\d-]+)"?/m)
    if (!match) continue
    const slug = file.replace(/\.md$/, '')
    guideLastmod.set(`${prefix}${slug}/`, match[1])
  }
}

export default defineConfig({
  site: 'https://fapiaoxiazi.com',
  // 页面 URL 统一带斜杠（目录格式），同时不把 /api/* 无斜杠地址 301 掉。
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
  // Cloudflare Workers：页面默认预渲染，/api/* 按需运行。
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false,
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    starlight({
      title: '发票匣子',
      description: '从收票、核对、归集到合并打印的完整操作说明与实用指南。',
      favicon: '/favicon.svg',
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
        en: { label: 'English', lang: 'en' },
      },
      defaultLocale: 'root',
      disable404Route: true,
      credits: false,
      sidebar: [
        { slug: 'guide' },
        {
          label: '发票与报销指南',
          translations: { en: 'Guides' },
          items: [{ autogenerate: { directory: 'guides' } }],
        },
      ],
      customCss: ['./src/styles/starlight.css'],
      head: [{ tag: 'script', attrs: { src: '/site-entry.js', defer: true } }],
    }),
    react(),
    sitemap({
      i18n: {
        defaultLocale: 'zh-CN',
        locales: {
          'zh-CN': 'zh-CN',
          en: 'en',
        },
      },
      filter: (page) => !starlightFallbackPaths.has(new URL(page).pathname),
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