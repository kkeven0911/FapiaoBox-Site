// 后台鉴权：密码只存 PBKDF2 哈希（环境变量 ADMIN_PASSWORD_HASH），会话用 HMAC 签名的 Cookie。
// 格式：pbkdf2_sha256$<迭代次数>$<salt base64url>$<hash base64url>
import type { SiteEnv } from './env'

export const SESSION_COOKIE = 'fb_admin'
export const SESSION_TTL_SECONDS = 8 * 60 * 60

const encoder = new TextEncoder()

export function toBase64Url(bytes: Uint8Array) {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function fromBase64Url(str: string) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : ''
  const bin = atob(b64 + pad)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export function constantTimeEqual(a: string | Uint8Array, b: string | Uint8Array) {
  const aa = typeof a === 'string' ? encoder.encode(a) : a
  const bb = typeof b === 'string' ? encoder.encode(b) : b
  if (aa.length !== bb.length) return false
  let diff = 0
  for (let i = 0; i < aa.length; i++) diff |= aa[i] ^ bb[i]
  return diff === 0
}

export function parsePasswordHash(stored: string) {
  const parts = String(stored || '').split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return null
  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 600000) return null
  try {
    const salt = fromBase64Url(parts[2])
    const hash = fromBase64Url(parts[3])
    if (!salt.length || hash.length !== 32) return null
    return { iterations, salt, hash }
  } catch {
    return null
  }
}

export async function derivePasswordHash(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    256,
  )
  return new Uint8Array(bits)
}

export async function verifyPassword(password: string, stored: string) {
  const parsed = parsePasswordHash(stored)
  if (!parsed) return false
  const derived = await derivePasswordHash(password, parsed.salt, parsed.iterations)
  return constantTimeEqual(derived, parsed.hash)
}

/** 生成环境变量用的哈希串（部署脚本 / 本地测试用） */
export async function hashPassword(password: string, iterations = 100000) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derivePasswordHash(password, salt, iterations)
  return `pbkdf2_sha256$${iterations}$${toBase64Url(salt)}$${toBase64Url(hash)}`
}

async function hmacSign(secret: string, data: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data))
  return toBase64Url(new Uint8Array(sig))
}

export async function createSessionToken(secret: string, { user, now = Date.now() }: { user: string; now?: number }) {
  const payload = toBase64Url(
    encoder.encode(JSON.stringify({ u: user, iat: now, exp: now + SESSION_TTL_SECONDS * 1000 })),
  )
  const sig = await hmacSign(secret, payload)
  return `${payload}.${sig}`
}

export async function verifySessionToken(token: string, secret: string, now = Date.now()) {
  if (typeof token !== 'string') return null
  const idx = token.lastIndexOf('.')
  if (idx <= 0) return null
  const payload = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  const expected = await hmacSign(secret, payload)
  if (!constantTimeEqual(sig, expected)) return null
  try {
    const obj = JSON.parse(new TextDecoder().decode(fromBase64Url(payload)))
    if (!obj || typeof obj !== 'object') return null
    if (!Number.isFinite(obj.exp) || obj.exp <= now) return null
    return obj as { u: string; iat: number; exp: number }
  } catch {
    return null
  }
}

export function sessionCookie(token: string, maxAge = SESSION_TTL_SECONDS) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`
}

export function readCookie(request: Request, name: string) {
  const raw = request.headers.get('cookie') || ''
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim()
  }
  return ''
}

/** 返回 { ok, user, error, status }；配置缺失时明确报「后台未配置」 */
export async function requireAdmin(request: Request, env: SiteEnv) {
  const secret = env.ADMIN_SESSION_SECRET
  if (!secret || !env.ADMIN_USER || !env.ADMIN_PASSWORD_HASH) {
    return { ok: false as const, status: 503, error: '后台未配置' }
  }
  const token = readCookie(request, SESSION_COOKIE)
  if (!token) return { ok: false as const, status: 401, error: '未登录' }
  const payload = await verifySessionToken(token, secret)
  if (!payload || payload.u !== env.ADMIN_USER) return { ok: false as const, status: 401, error: '登录已过期' }
  return { ok: true as const, user: payload.u }
}