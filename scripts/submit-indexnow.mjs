#!/usr/bin/env node
/**
 * 通过 IndexNow 向 Bing / Yandex 等提交站点 URL。
 * key 文件必须可访问：https://fapiaoxiazi.com/<key>.txt
 * URL 列表直接读构建产物 dist/sitemap-0.xml，避免脚本里手维护列表过期。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const KEY = 'fapiaobox2026a1b2c3d4'
const HOST = 'fapiaoxiazi.com'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const LIMIT = 10000

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const xml = readFileSync(join(root, 'dist', 'sitemap-0.xml'), 'utf8')
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])

if (!urls.length) {
  console.error('sitemap-0.xml 里没有 URL，先跑 npm run build')
  process.exit(1)
}

for (let i = 0; i < urls.length; i += LIMIT) {
  const batch = urls.slice(i, i + LIMIT)
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: batch,
    }),
  })
  console.log(`batch ${i / LIMIT + 1}: ${batch.length} urls -> ${res.status}`, (await res.text()).slice(0, 300))
  if (!res.ok) process.exit(1)
}
console.log(`submitted ${urls.length} urls`)