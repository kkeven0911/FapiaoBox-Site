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

/** 记录一次活跃心跳：同一天同设备合并为一行 */
export async function recordPing(env, { installId, version, now = Date.now() }) {
  const day = dayKey(now)
  await env.DB.prepare(
    `INSERT INTO update_pings (day, install_id, version, pings, first_seen_at, last_seen_at)
     VALUES (?, ?, ?, 1, ?, ?)
     ON CONFLICT(day, install_id) DO UPDATE SET
       last_seen_at = excluded.last_seen_at,
       pings = update_pings.pings + 1,
       version = CASE WHEN excluded.version != '' THEN excluded.version ELSE update_pings.version END`,
  )
    .bind(day, installId, version || '', now, now)
    .run()
}

/** 记录一次下载事件（按天去重） */
export async function recordDownload(env, { channel, version, dedupSource, now = Date.now() }) {
  const day = dayKey(now)
  const dedup = await sha256Hex(`${day}|${channel}|${dedupSource}`, 32)
  await env.DB.prepare(
    `INSERT OR IGNORE INTO download_events (day, channel, version, dedup_hash, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(day, channel, version || '', dedup, now)
    .run()
}