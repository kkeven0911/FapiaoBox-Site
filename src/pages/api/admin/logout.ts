import type { APIRoute } from 'astro'
import { json } from '../../../lib/stats'
import { clearSessionCookie } from '../../../lib/admin-auth'

export const prerender = false

export const POST: APIRoute = async () => {
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() })
}