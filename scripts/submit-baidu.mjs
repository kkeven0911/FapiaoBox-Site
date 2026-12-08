#!/usr/bin/env node
// 把 sitemap 里的网址推给百度普通收录 API。
// 用法：node scripts/submit-baidu.mjs            （读 BAIDU_TOKEN 或 baidu.env.cmd）
//       node scripts/submit-baidu.mjs 8          （只推前 8 条，默认 10 条）
// 百度按天配额，返回 over quota 就明天再跑；不要循环重试。

import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const SITE = 'https://fapiaoxiazi.com'
const LIMIT = Number(process.argv[2] || 10)

function readEnvFile() {
  const file = path.join(root, 'baidu.env.cmd')
  if (!fs.existsSync(file)) return {}
  const out = {}
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*set\s+(\w+)=(.*)$/i)
    if (m) out[m[1].toUpperCase()] = m[2].trim()
  }
  return out
}

const env = { ...readEnvFile(), ...process.env }
const token = env.BAIDU_TOKEN
if (!token) {
  console.error('缺少 BAIDU_TOKEN。在 baidu.env.cmd 里写 set BAIDU_TOKEN=...')
  process.exit(1)
}

const sitemapFile = path.join(root, 'dist', 'sitemap-0.xml')
if (!fs.existsSync(sitemapFile)) {
  console.error('找不到 dist/sitemap-0.xml，先 npm run build')
  process.exit(1)
}

// 索引型 sitemap 百度不接受；这里只取 urlset 里的 loc，按顺序推。
const xml = fs.readFileSync(sitemapFile, 'utf8')
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1].trim())
  .filter((u) => u.startsWith(SITE))
  .slice(0, LIMIT)

if (!urls.length) {
  console.error('sitemap 里没有可推送的网址')
  process.exit(1)
}

const api = `http://data.zz.baidu.com/urls?site=${SITE}&token=${token}`
const res = await fetch(api, {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain' },
  body: urls.join('\n'),
})
const body = await res.text()
console.log(`推送 ${urls.length} 条：`)
console.log(body)

try {
  const json = JSON.parse(body)
  if (json.error === 400 && /over quota/i.test(json.message || '')) {
    console.log('今日配额已用完，明天再跑。')
  }
} catch {
  // 百度偶尔返回非 JSON，原样打印即可
}
