// 统计接口共用的纯函数：响应、日期分桶、匿名哈希、入库。
// 不依赖第三方库，桌面端上报与官网下载都通过这里落库。

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  })
}

/** 按北京时间切日（固定 UTC+8，避免跨零点日期错位） */
export function dayKey(ts = Date.now()) {
  return new Date(ts + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export async function sha256Hex(text, chars = 64) {
  const bytes = new TextEncoder().encode(text)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  const hex = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return chars > 0 ? hex.slice(0, chars) : hex
}

/** 版本号只允许数字、点、连字符、加号，挡住奇怪输入和注入 */
export function sanitizeVersion(v) {
  const s = typeof v === 'string' ? v.trim() : ''
  return /^[0-9][0-9A-Za-z.+-]{0,31}$/.test(s) ? s : ''
}

export function sanitizeInstallId(id) {
  const s = typeof id === 'string' ? id.trim() : ''
  return /^[A-Za-z0-9_-]{8,64}$/.test(s) ? s : ''
}

export function clientIp(request) {
  return (
    request.headers.get('cf-connecting-ip') ||
    (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    ''
  )
}

/** 从 User-Agent 解析系统 / 设备类型 / 浏览器（只做统计展示，不追求完全精确） */
export function parseUserAgent(uaRaw) {
  const s = String(uaRaw || '')
  const isScript = /^(curl\/|wget\/|python-|go-http-client|axios\/|node-fetch|okhttp|java\/|postmanruntime)/i.test(s)
  const isBot = /bot|crawler|spider|crawl|slurp|bingpreview|facebookexternalhit|headlesschrome/i.test(s)
  let device = 'unknown'
  if (isScript || isBot) device = 'bot'
  else if (/iPad|Tablet|PlayBook|Silk/i.test(s)) device = 'tablet'
  else if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(s)) device = 'mobile'
  else if (/Windows NT|Macintosh|Mac OS X|Linux|X11|CrOS/i.test(s)) device = 'desktop'

  let os = ''
  if (/Windows NT 10\.0/i.test(s)) os = 'Windows 10/11'
  else if (/Windows NT 6\.3/i.test(s)) os = 'Windows 8.1'
  else if (/Windows NT 6\.[12]/i.test(s)) os = 'Windows 7/8'
  else if (/Windows/i.test(s)) os = 'Windows'
  else if (/iPhone|iPad|iPod/i.test(s)) os = 'iOS'
  else if (/Android/i.test(s)) os = 'Android'
  else if (/Mac OS X|Macintosh/i.test(s)) os = 'macOS'
  else if (/CrOS/i.test(s)) os = 'ChromeOS'
  else if (/Linux|X11/i.test(s)) os = 'Linux'

  const ver = (re) => (s.match(re) || [])[1] || ''
  let browser = ''
  if (isScript) browser = '脚本/程序'
  else if (isBot) browser = '爬虫/机器人'
  else if (/MicroMessenger/i.test(s)) browser = '微信内置浏览器'
  else if (/Edg\//i.test(s)) browser = `Edge ${ver(/Edg\/(\d+)/)}`.trim()
  else if (/OPR\//i.test(s)) browser = `Opera ${ver(/OPR\/(\d+)/)}`.trim()
  else if (/Chrome\//i.test(s)) browser = `Chrome ${ver(/Chrome\/(\d+)/)}`.trim()
  else if (/Firefox\//i.test(s)) browser = `Firefox ${ver(/Firefox\/(\d+)/)}`.trim()
  else if (/Version\//i.test(s) && /Safari\//i.test(s)) browser = `Safari ${ver(/Version\/(\d+)/)}`.trim()
  else if (s) browser = '其他'

  return { os, device, browser }
}

/** 只保留来源页面的主机 + 路径，不保存 query（可能含敏感参数） */
export function sanitizeReferer(refRaw) {
  const s = String(refRaw || '').trim()
  if (!s) return ''
  try {
    const u = new URL(s)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return ''
    return `${u.host.toLowerCase()}${u.pathname}`.slice(0, 160)
  } catch {
    return ''
  }
}

/** IPv4 保留 /24、IPv6 保留 /48 近似网段，不存完整地址 */
export function ipPrefix(ipRaw) {
  const ip = String(ipRaw || '').trim().replace(/^::ffff:/i, '')
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
    return `${ip.split('.').slice(0, 3).join('.')}.x`
  }
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean)
    if (parts.length) return `${parts.slice(0, 3).join(':')}::x`.slice(0, 64)
  }
  return ''
}

/** 汇总一次请求里可用于下载明细的粗粒度信息（不含完整 IP） */
export function requestDetails(request) {
  const ua = request.headers.get('user-agent') || ''
  const parsed = parseUserAgent(ua)
  const cf = request.cf || {}
  return {
    ...parsed,
    country: String(cf.country || '').slice(0, 8),
    region: String(cf.region || cf.regionCode || '').slice(0, 64),
    city: String(cf.city || '').slice(0, 64),
    referer: sanitizeReferer(request.headers.get('referer') || ''),
    ipPrefix: ipPrefix(clientIp(request)),
    ip: String(clientIp(request)).slice(0, 64),
  }
}

/** 记录一次活跃心跳：同一天同设备合并为一行；明细含最新系统/IP/地区 */
export async function recordPing(env, { installId, version, details, now = Date.now() }) {
  const day = dayKey(now)
  const d = details || {}
  await env.DB.prepare(
    `INSERT INTO update_pings (day, install_id, version, pings, first_seen_at, last_seen_at, os, ip, country, region, city)
     VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(day, install_id) DO UPDATE SET
       last_seen_at = excluded.last_seen_at,
       pings = update_pings.pings + 1,
       version = CASE WHEN excluded.version != '' THEN excluded.version ELSE update_pings.version END,
       os = CASE WHEN excluded.os != '' THEN excluded.os ELSE update_pings.os END,
       ip = CASE WHEN excluded.ip != '' THEN excluded.ip ELSE update_pings.ip END,
       country = CASE WHEN excluded.country != '' THEN excluded.country ELSE update_pings.country END,
       region = CASE WHEN excluded.region != '' THEN excluded.region ELSE update_pings.region END,
       city = CASE WHEN excluded.city != '' THEN excluded.city ELSE update_pings.city END`,
  )
    .bind(
      day,
      installId,
      version || '',
      now,
      now,
      String(d.os || '').slice(0, 32),
      String(d.ip || '').slice(0, 64),
      String(d.country || '').slice(0, 8),
      String(d.region || '').slice(0, 64),
      String(d.city || '').slice(0, 64),
    )
    .run()
}

/** 记录一次下载事件（按天去重）；保存粗粒度明细与完整 IP（完整 IP 由定时任务 30 天后清除） */
export async function recordDownload(env, { channel, version, dedupSource, details, now = Date.now() }) {
  const day = dayKey(now)
  const dedup = await sha256Hex(`${day}|${channel}|${dedupSource}`, 32)
  const d = details || {}
  await env.DB.prepare(
    `INSERT OR IGNORE INTO download_events
       (day, channel, version, dedup_hash, created_at, os, device, browser, country, region, city, referer, ip_prefix, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      day,
      channel,
      version || '',
      dedup,
      now,
      String(d.os || '').slice(0, 32),
      String(d.device || '').slice(0, 16),
      String(d.browser || '').slice(0, 48),
      String(d.country || '').slice(0, 8),
      String(d.region || '').slice(0, 64),
      String(d.city || '').slice(0, 64),
      String(d.referer || '').slice(0, 160),
      String(d.ipPrefix || '').slice(0, 64),
      String(d.ip || '').slice(0, 64),
    )
    .run()
}