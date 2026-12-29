// XML 发票阅读器的匿名使用计数（与 /api/use 的合并计数同一套口径）。
// 只存「某天某个 IP+UA 的哈希」和时间，不存原始 IP、不接触 XML 内容。
import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { json } from '../../lib/stats'

export const prerender = false

async function digest(text: string) {
  const bytes = new TextEncoder().encode(text)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const db = env.DB
    const ip = request.headers.get('cf-connecting-ip') || ''
    const ua = request.headers.get('user-agent') || ''
    const day = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const ipHash = (await digest(`${ip}|${ua}|${day}|fapiaobox-xml`)).slice(0, 32)

    // 同一浏览器一小时最多记 6 次，挡住刷新和简单刷量
    const hourAgo = Date.now() - 60 * 60 * 1000
    const recent = await db
      .prepare('SELECT COUNT(*) AS n FROM xml_uses WHERE ip_hash = ? AND created_at > ?')
      .bind(ipHash, hourAgo)
      .first<{ n: number }>()

    if (Number(recent?.n || 0) < 6) {
      await db.prepare('INSERT INTO xml_uses (created_at, ip_hash) VALUES (?, ?)').bind(Date.now(), ipHash).run()
    }

    return json({ ok: true })
  } catch {
    return json({ ok: false }, 500)
  }
}