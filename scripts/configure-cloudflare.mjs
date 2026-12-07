#!/usr/bin/env node
/**
 * 自动配置 Cloudflare：
 *   1. 为 fapiaobox.download / www 创建 proxied CNAME（指向 fapiaobox.pages.dev）
 *   2. 把两个域名挂到 Pages 项目 fapiaobox
 *   3. 尝试创建 www -> apex 的 301 Redirect Rule
 *   4. 检查域名状态
 *
 * 需要 cloudflare.env.cmd（或环境变量）：
 *   CLOUDFLARE_API_TOKEN  — 权限：Zone.DNS Edit、Account.Cloudflare Pages Edit、Zone.Zone Read
 *   CLOUDFLARE_ACCOUNT_ID
 *
 * 可选：
 *   CLOUDFLARE_ZONE_ID    — 不填则按域名查询
 *
 * 用法：
 *   node scripts/configure-cloudflare.mjs
 *   node scripts/configure-cloudflare.mjs --check   # 只检查，不改
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const siteRoot = path.resolve(__dirname, '..')
const envFile = path.join(siteRoot, 'cloudflare.env.cmd')

const DOMAIN = 'fapiaobox.download'
const WWW = `www.${DOMAIN}`
const PAGES_HOST = 'fapiaobox.pages.dev'
const PROJECT = 'fapiaobox'
const API = 'https://api.cloudflare.com/client/v4'

function loadEnvFile() {
  if (!fs.existsSync(envFile)) return
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*set\s+([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i)
    if (match) process.env[match[1]] = match[2]
  }
}

function fail(message) {
  console.error(`[configure] ${message}`)
  process.exit(1)
}

function log(message) {
  console.log(`[configure] ${message}`)
}

loadEnvFile()

const token = process.env.CLOUDFLARE_API_TOKEN
const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
const checkOnly = process.argv.includes('--check')

if (!token) {
  fail(
    '缺少 CLOUDFLARE_API_TOKEN。\n' +
      '  复制 cloudflare.env.example.cmd 为 cloudflare.env.cmd，填入 Token 和 Account ID。\n' +
      '  Token 权限：Zone.DNS Edit、Account.Cloudflare Pages Edit、Zone.Zone Read。'
  )
}
if (!accountId) fail('缺少 CLOUDFLARE_ACCOUNT_ID。')

async function cf(pathname, options = {}) {
  const res = await fetch(API + pathname, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  const data = await res.json().catch(() => null)
  if (!res.ok || !data || data.success === false) {
    const detail = data?.errors?.map((e) => `${e.code}: ${e.message}`).join('; ')
    const error = new Error(`${res.status} ${detail || res.statusText}`)
    error.status = res.status
    error.data = data
    throw error
  }
  return data.result
}

async function verifyToken() {
  const res = await fetch(`${API}/user/tokens/verify`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.success) {
    fail(`Token 校验失败：${data?.errors?.[0]?.message || res.statusText}`)
  }
  log(`Token 有效：${data.result.status}`)
}

async function getZoneId() {
  if (process.env.CLOUDFLARE_ZONE_ID) return process.env.CLOUDFLARE_ZONE_ID
  const zones = await cf(`/zones?name=${encodeURIComponent(DOMAIN)}`)
  if (!zones.length) fail(`找不到 zone ${DOMAIN}；确认域名在这个 Cloudflare 账号下。`)
  return zones[0].id
}

async function ensureCname(zoneId, name) {
  const records = await cf(
    `/zones/${zoneId}/dns_records?name=${encodeURIComponent(name)}&per_page=100`
  )

  const conflicting = records.filter((r) => ['A', 'AAAA'].includes(r.type))
  if (conflicting.length) {
    fail(
      `${name} 已有 ${conflicting.map((r) => r.type).join('/')} 记录。\n` +
        '  请先在 Cloudflare DNS 页面删除冲突记录，再重跑本脚本。'
    )
  }

  const existing = records.find((r) => r.type === 'CNAME')
  if (existing) {
    const same = existing.content === PAGES_HOST && existing.proxied === true
    if (same) {
      log(`CNAME 已存在：${name} -> ${PAGES_HOST}（proxied）`)
      return
    }
    await cf(`/zones/${zoneId}/dns_records/${existing.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        type: 'CNAME',
        name,
        content: PAGES_HOST,
        proxied: true,
        ttl: 1,
      }),
    })
    log(`已更新 CNAME：${name} -> ${PAGES_HOST}（proxied）`)
    return
  }

  await cf(`/zones/${zoneId}/dns_records`, {
    method: 'POST',
    body: JSON.stringify({
      type: 'CNAME',
      name,
      content: PAGES_HOST,
      proxied: true,
      ttl: 1,
    }),
  })
  log(`已创建 CNAME：${name} -> ${PAGES_HOST}（proxied）`)
}

async function ensurePagesDomain(name) {
  try {
    await cf(`/accounts/${accountId}/pages/projects/${PROJECT}/domains`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
    log(`已挂到 Pages：${name}`)
  } catch (error) {
    if (error.status === 403) {
      log(`Token 缺少 Pages Edit；${name} 已在此前的 OAuth 步骤添加，继续。`)
      return
    }
    const message = String(error.message || '')
    if (/already|exist|duplicate|8000000|8000015/i.test(message)) {
      log(`Pages 域名已存在：${name}`)
      return
    }
    throw error
  }
}

async function ensureWwwRedirect(zoneId) {
  const rule = {
    action: 'redirect',
    action_parameters: {
      from_value: {
        status_code: 301,
        target_url: {
          expression: `concat("https://${DOMAIN}", http.request.uri.path)`,
        },
        preserve_query_string: true,
      },
    },
    expression: `(http.host eq "${WWW}")`,
    description: `${WWW} to ${DOMAIN}`,
    enabled: true,
  }

  const endpoint = `/zones/${zoneId}/rulesets/phases/http_request_dynamic_redirect/entrypoint`

  let existingRules = []
  try {
    const entry = await cf(endpoint)
    existingRules = Array.isArray(entry.rules) ? entry.rules : []
  } catch (error) {
    if (error.status !== 404) {
      log(`读取 Redirect Rules 失败：${error.message}`)
      log('跳过自动跳转；可在 Cloudflare Rules → Redirect Rules 手动加一条 www -> apex 301。')
      return
    }
  }

  const merged = [
    ...existingRules.filter((r) => r.description !== rule.description),
    rule,
  ]

  try {
    await cf(endpoint, {
      method: 'PUT',
      body: JSON.stringify({ rules: merged }),
    })
    log(`已配置 www -> apex 301：${WWW} -> ${DOMAIN}`)
  } catch (error) {
    log(`创建 Redirect Rule 失败：${error.message}`)
    log('Token 可能缺少「Zone → Single Redirect → Edit」权限；可手动在 Rules 页面添加。')
  }
}

async function checkDomains() {
  try {
    const domains = await cf(
      `/accounts/${accountId}/pages/projects/${PROJECT}/domains`
    )
    for (const domain of domains) {
      const verification = domain.verification_data?.status || '-'
      const validation = domain.validation_data?.status || '-'
      console.log(
        `  ${domain.name}: status=${domain.status} verification=${verification} validation=${validation}`
      )
    }
  } catch (error) {
    if (error.status === 403) {
      log('Token 缺少 Pages Read；跳过 API 状态检查，改用 HTTPS 检查。')
      return
    }
    throw error
  }
}

async function fetchStatus(url) {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    const res = await fetch(url, { redirect: 'manual', signal: controller.signal })
    clearTimeout(timeout)
    return `${res.status} ${res.headers.get('location') || ''}`.trim()
  } catch (error) {
    return `ERR ${error.message}`
  }
}

async function main() {
  await verifyToken()
  const zoneId = await getZoneId()
  log(`Zone ID：${zoneId}`)

  if (checkOnly) {
    log('只检查模式，不修改 DNS。')
  } else {
    await ensureCname(zoneId, DOMAIN)
    await ensureCname(zoneId, WWW)
    await ensurePagesDomain(DOMAIN)
    await ensurePagesDomain(WWW)
    await ensureWwwRedirect(zoneId)
  }

  log('等待 Cloudflare 校验（最多 60 秒）...')
  for (let i = 0; i < 12; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5000))
    try {
      const domains = await cf(
        `/accounts/${accountId}/pages/projects/${PROJECT}/domains`
      )
      const allActive = domains.every((d) => d.status === 'active')
      if (allActive) break
    } catch {
      // 忽略轮询错误
    }
  }

  log('Pages 自定义域状态：')
  await checkDomains()

  log(`https://${DOMAIN}/ -> ${await fetchStatus(`https://${DOMAIN}/`)}`)
  log(`https://${WWW}/ -> ${await fetchStatus(`https://${WWW}/`)}`)
  log(`https://${PAGES_HOST}/ -> ${await fetchStatus(`https://${PAGES_HOST}/`)}`)
}

main().catch((error) => {
  console.error(`[configure] 失败：${error.message}`)
  if (error.status === 403) {
    console.error('[configure] 403 通常是 Token 权限不足：需要 Zone.DNS Edit + Account.Cloudflare Pages Edit。')
  }
  process.exit(1)
})
