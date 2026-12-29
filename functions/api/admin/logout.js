import { json } from '../../_lib/stats-core.js'
import { clearSessionCookie } from '../../_lib/admin-auth.js'

export async function onRequestPost() {
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() })
}