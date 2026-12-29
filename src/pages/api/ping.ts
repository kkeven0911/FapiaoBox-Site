// 桌面端匿名上报入口：只接收「当前版本 + 随机安装标识」，不含发票、账号或机器信息。
// 应用内更新下载另发一次事件，用来把自动更新与手动下载分开统计。
import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { json, sanitizeVersion, sanitizeInstallId, recordPing, recordDownload, requestDetails } from '../../lib/stats'

export const prerender = false

const UPDATE_SOURCES = new Set(['gitcode', 'github'])

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return json({ ok: false, error: 'invalid body' }, 400)
  }
  if (!body || typeof body !== 'object') return json({ ok: false, error: 'invalid body' }, 400)

  const kind = body.k
  const installId = sanitizeInstallId(body.id)
  const version = sanitizeVersion(body.v)
  if (!installId || !version) return json({ ok: false, error: 'invalid params' }, 400)

  try {
    if (kind === 'check') {
      const base = requestDetails(request)
      await recordPing(env.DB, {
        installId,
        version,
        details: { ...base, os: 'Windows', device: 'desktop', browser: 'FapiaoBox', referer: '' },
      })
      return json({ ok: true })
    }
    if (kind === 'update_download') {
      const source = UPDATE_SOURCES.has(String(body.s)) ? String(body.s) : 'gitcode'
      const base = requestDetails(request)
      await recordDownload(env.DB, {
        channel: `update-${source}`,
        version,
        dedupSource: installId,
        // 应用内更新只发生在 Windows 桌面端；来源页不适用
        details: { ...base, os: 'Windows', device: 'desktop', browser: 'FapiaoBox', referer: '' },
      })
      return json({ ok: true })
    }
    return json({ ok: false, error: 'unknown kind' }, 400)
  } catch {
    return json({ ok: false, error: 'storage unavailable' }, 500)
  }
}