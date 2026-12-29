// 官网主下载按钮的计数跳转：记一次 web-direct 下载，再 302 到 R2 的安装包。
// 版本号白名单校验，重定向目标固定为 dl.fapiaobox.download，不接受外部任意地址。
import type { APIRoute } from 'astro'
import { env } from '../../lib/env'
import { json, sanitizeVersion, recordDownload, clientIp, sha256Hex, requestDetails } from '../../lib/stats'

export const prerender = false

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url)
  const version = sanitizeVersion(url.searchParams.get('v') || '')
  if (!version) return json({ ok: false, error: 'missing version' }, 400)

  try {
    const ip = clientIp(request)
    const ua = request.headers.get('user-agent') || ''
    const source = await sha256Hex(`${ip}|${ua}`, 32)
    await recordDownload(env.DB, {
      channel: 'web-direct',
      version,
      dedupSource: source,
      details: requestDetails(request),
    })
  } catch {
    // 统计失败不能挡住用户下载
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://dl.fapiaobox.download/FapiaoBox-Setup-${version}.exe`,
      'Cache-Control': 'no-store',
    },
  })
}