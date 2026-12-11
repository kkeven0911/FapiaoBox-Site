#!/usr/bin/env node
/**
 * 站点迁移日常体检：旧域 301、新域 canonical/robots、sitemap 完整性。
 * 用法：node tools/seo-monitor.mjs [--json]
 * 退出码：0 = 全绿；1 = 有异常（异常清单见输出）。
 */
const NEW = 'https://fapiaoxiazi.com'
const OLD = 'https://fapiaobox.download'
const GOOGLEBOT =
  'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
const PATHS = [
  '/',
  '/merge/',
  '/download/',
  '/about/',
  '/guide/',
  '/guides/',
  '/privacy/',
  '/terms/',
  '/changelog/',
  '/guides/a4-invoice-merge-print/',
]
const issues = []
const checks = []

async function req(url, { ua, redirect = 'follow' } = {}) {
  const res = await fetch(url, {
    redirect,
    signal: AbortSignal.timeout(20000),
    headers: { 'user-agent': ua || 'seo-monitor/1.0' },
  })
  return res
}

function note(ok, label, detail = '') {
  checks.push({ ok, label, detail })
  if (!ok) issues.push(`${label}${detail ? ` — ${detail}` : ''}`)
}

async function checkOldToNew(path, ua, tag) {
  const url = OLD + path
  try {
    const res = await req(url, { ua, redirect: 'manual' })
    const loc = res.headers.get('location') || ''
    const expected = NEW + path
    const ok = res.status === 301 && loc.replace(/\/$/, '') === expected.replace(/\/$/, '')
    note(ok, `${tag} 旧域 301 ${path}`, ok ? '' : `status=${res.status} location=${loc || '(none)'}`)
  } catch (error) {
    note(false, `${tag} 旧域 301 ${path}`, error.message)
  }
}

async function checkNewPage(path) {
  const url = NEW + path
  try {
    const res = await req(url)
    const html = res.status === 200 ? await res.text() : ''
    const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || ''
    const noindex = /<meta[^>]+name="robots"[^>]+noindex/i.test(html)
    const expected = NEW + path
    const ok = res.status === 200 && canonical.replace(/\/$/, '') === expected.replace(/\/$/, '') && !noindex
    note(
      ok,
      `新域页面 ${path}`,
      ok ? '' : `status=${res.status} canonical=${canonical || '(none)'}${noindex ? ' noindex' : ''}`,
    )
  } catch (error) {
    note(false, `新域页面 ${path}`, error.message)
  }
}

async function fetchSitemapUrls() {
  const index = await req(NEW + '/sitemap-index.xml')
  if (index.status !== 200) {
    note(false, 'sitemap-index.xml', `status=${index.status}`)
    return []
  }
  const xml = await index.text()
  const children = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  let urls = []
  for (const child of children) {
    const res = await req(child)
    if (res.status !== 200) {
      note(false, `子 sitemap ${child}`, `status=${res.status}`)
      continue
    }
    const body = await res.text()
    urls.push(...[...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))
  }
  note(urls.length > 0, 'sitemap 可读', `共 ${urls.length} 个 URL`)
  return urls
}

async function main() {
  for (const path of PATHS) await checkOldToNew(path, GOOGLEBOT, 'Googlebot')
  for (const path of PATHS) await checkNewPage(path)

  try {
    const robots = await req(NEW + '/robots.txt')
    const text = robots.status === 200 ? await robots.text() : ''
    note(
      robots.status === 200 && text.includes('Sitemap: ' + NEW + '/sitemap-index.xml'),
      'robots.txt 声明 sitemap',
      robots.status === 200 ? '' : `status=${robots.status}`,
    )
  } catch (error) {
    note(false, 'robots.txt', error.message)
  }

  const sitemapUrls = await fetchSitemapUrls()
  for (const url of sitemapUrls) {
    try {
      const res = await req(url)
      const html = res.status === 200 ? await res.text() : ''
      const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || ''
      const noindex = /<meta[^>]+name="robots"[^>]+noindex/i.test(html)
      const ok = res.status === 200 && canonical.replace(/\/$/, '') === url.replace(/\/$/, '') && !noindex
      note(ok, `sitemap 页面 ${url}`, ok ? '' : `status=${res.status} canonical=${canonical || '(none)'}`)
    } catch (error) {
      note(false, `sitemap 页面 ${url}`, error.message)
    }
  }

  const json = process.argv.includes('--json')
  const result = { checkedAt: new Date().toISOString(), ok: issues.length === 0, issues, checks }
  if (json) {
    console.log(JSON.stringify(result, null, 2))
  } else {
    for (const c of checks) if (!c.ok) console.log(`✗ ${c.label}${c.detail ? ` — ${c.detail}` : ''}`)
    console.log(
      issues.length
        ? `\n共 ${issues.length} 个异常 / 检查 ${checks.length} 项`
        : `全绿：${checks.length} 项检查全部通过`,
    )
  }
  process.exit(issues.length ? 1 : 0)
}

main().catch((error) => {
  console.error('监控脚本执行失败：', error)
  process.exit(2)
})