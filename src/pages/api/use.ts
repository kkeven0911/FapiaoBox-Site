// 在线合并页的匿名使用计数。
// 只存「某天某个 IP+UA 的哈希」和时间，不存原始 IP、不接触发票内容。
import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { json } from '../../lib/stats'

export const prerender = false

async function digest(text: string) {
  const bytes = new TextEncoder().encode(text)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function total(db: D1Database) {
  const row = await db.prepare('SELECT COUNT(*) AS n FROM merges').first<{ n: number }>()
  return Number(row?.n || 0)
}

export const GET: APIRoute = async () => {
  try {
    return json({ count: await total(env.DB) })
  } catch {
    return json({ count: null }, 500)
  }
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const db = env.DB
    const ip = request.headers.get('cf-connecting-ip') || ''
    const ua = request.headers.get('user-agent') || ''
    const day = new Date().toISOString().slice(0, 10)
    const ipHash = (await digest(`${ip}|${ua}|${day}|fapiaobox-merge`)).slice(0, 32)

    // 同一浏览器一小时最多记 6 次，挡住刷新和简单刷量
    const hourAgo = Date.now() - 60 * 60 * 1000
    const recent = await db
      .prepare('SELECT COUNT(*) AS n FROM merges WHERE ip_hash = ? AND created_at > ?')
      .bind(ipHash, hourAgo)
      .first<{ n: number }>()

    if (Number(recent?.n || 0) < 6) {
      await db.prepare('INSERT INTO merges (created_at, ip_hash) VALUES (?, ?)').bind(Date.now(), ipHash).run()
    }

    return json({ count: await total(db) })
  } catch {
    return json({ count: null }, 500)
  }
}