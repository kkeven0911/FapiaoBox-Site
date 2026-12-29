// 后台登录：账号 + 密码，密码与 ADMIN_PASSWORD_HASH 做 PBKDF2 校验。
// 连续失败按 IP 限流（15 分钟 5 次），成功下发 HMAC 签名的 HttpOnly Cookie。
import type { APIRoute } from 'astro'
import { env } from '../../../lib/env'
import { json, clientIp, sha256Hex } from '../../../lib/stats'
import {
  verifyPassword,
  createSessionToken,
  sessionCookie,
  constantTimeEqual,
} from '../../../lib/admin-auth'

export const prerender = false

const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILS = 5

async function recentFails(db: D1Database, ipHash: string, now: number) {
  const row = await db
    .prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND ok = 0 AND at > ?')
    .bind(ipHash, now - WINDOW_MS)
    .first<{ n: number }>()
  return Number(row?.n || 0)
}

async function recordAttempt(db: D1Database, ipHash: string, ok: boolean, now: number) {
  await db
    .prepare('INSERT INTO login_attempts (ip_hash, ok, at) VALUES (?, ?, ?)')
    .bind(ipHash, ok ? 1 : 0, now)
    .run()
  if (ok) {
    // 登录成功顺手清掉该 IP 的失败记录，并清一天前的旧记录
    await db.prepare('DELETE FROM login_attempts WHERE ip_hash = ? AND ok = 0').bind(ipHash).run()
  }
  await db.prepare('DELETE FROM login_attempts WHERE at < ?').bind(now - 24 * 60 * 60 * 1000).run()
}

export const POST: APIRoute = async ({ request }) => {
  if (!env.ADMIN_USER || !env.ADMIN_PASSWORD_HASH || !env.ADMIN_SESSION_SECRET) {
    return json({ ok: false, error: '后台未配置' }, 503)
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ ok: false, error: '请求无效' }, 400)
  }
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!username || !password) return json({ ok: false, error: '请输入账号和密码' }, 400)

  const db = env.DB
  const ip = clientIp(request)
  const now = Date.now()
  let ipHash = ''
  try {
    ipHash = await sha256Hex(`${ip}|${request.headers.get('user-agent') || ''}`, 32)
    if ((await recentFails(db, ipHash, now)) >= MAX_FAILS) {
      return json({ ok: false, error: '失败次数过多，请 15 分钟后再试' }, 429)
    }
  } catch {
    return json({ ok: false, error: '鉴权服务暂不可用' }, 503)
  }

  // 用户名与密码都在服务端比较，过程常量时间，不泄露是哪一项错了
  const userHashIn = await sha256Hex(username)
  const userHashStored = await sha256Hex(String(env.ADMIN_USER))
  const userOk = constantTimeEqual(userHashIn, userHashStored)
  const passOk = await verifyPassword(password, String(env.ADMIN_PASSWORD_HASH))

  try {
    await recordAttempt(db, ipHash, userOk && passOk, now)
  } catch {
    // 记录失败不影响本次登录判断
  }
  if (!userOk || !passOk) return json({ ok: false, error: '账号或密码不正确' }, 401)

  const token = await createSessionToken(env.ADMIN_SESSION_SECRET, { user: env.ADMIN_USER, now })
  return json({ ok: true, user: env.ADMIN_USER }, 200, { 'set-cookie': sessionCookie(token) })
}