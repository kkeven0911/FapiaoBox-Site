#!/usr/bin/env node
/**
 * 校验构建后的 URL 集合与线上 sitemap 完全一致，并检查每个静态页面文件存在。
 * 用法：npm run verify:urls
 */
import fs from 'node:fs'
import path from 'node:path'
import { findAssetDir } from './fallback-routes.mjs'

const SITE = 'https://fapiaoxiazi.com'

function parseSitemap(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ''))
}

const assetDir = findAssetDir()
if (!assetDir) {
  console.error('[verify-urls] 先运行 npm run build，找不到 .cloudflare/output 下的构建产物')
  process.exit(1)
}

const localXml = fs.readFileSync(path.join(assetDir, 'sitemap-0.xml'), 'utf8')
const localUrls = new Set(parseSitemap(localXml))

let liveXml
try {
  const res = await fetch(`${SITE}/sitemap-0.xml`, { headers: { 'user-agent': 'Mozilla/5.0' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  liveXml = await res.text()
} catch (error) {
  console.error(`[verify-urls] 拉取线上 sitemap 失败：${error.message}`)
  process.exit(1)
}
const liveUrls = new Set(parseSitemap(liveXml))

const missing = [...liveUrls].filter((url) => !localUrls.has(url))
const extra = [...localUrls].filter((url) => !liveUrls.has(url))

const missingFiles = []
let missingCanonical = 0
for (const url of localUrls) {
  if (url === '/') continue // 根路径按需渲染，不产出静态 index.html
  const rel = url.replace(/^\//, '').replace(/\/$/, '')
  const file = path.join(assetDir, rel, 'index.html')
  if (!fs.existsSync(file)) {
    missingFiles.push(url)
    continue
  }
  const html = fs.readFileSync(file, 'utf8')
  if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) continue
  const canonical = `<link rel="canonical" href="${SITE}${url}"`
  if (!html.includes(canonical)) missingCanonical++
}

console.log(`[verify-urls] 线上 ${liveUrls.size} 条，本地 ${localUrls.size} 条`)
if (missing.length) console.log('线上有但本地没有：', missing)
if (extra.length) console.log('本地多出：', extra)
if (missingFiles.length) console.log('缺少 HTML 文件：', missingFiles)
if (missingCanonical) console.log(`canonical 不一致的页面数：${missingCanonical}`)

if (missing.length || extra.length || missingFiles.length || missingCanonical) {
  process.exitCode = 1
} else {
  console.log('[verify-urls] 通过：URL 集合一致，静态页面与 canonical 正常')
}