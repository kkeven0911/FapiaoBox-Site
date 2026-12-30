// 官网宣传片仅限站内观看：从私有 R2 桶流式读取，拒绝站外引用与直接访问。
// 浏览器端仍会收到播放所需字节，无法阻止录屏或开发者工具抓取，这里只封住下载入口与直链。
import type { APIRoute } from 'astro'
import { env } from '../../lib/env'

export const prerender = false

const KEY = 'promo/promo-81s.mp4'

export const GET: APIRoute = async ({ request }) => {
  const url = new URL(request.url)
  const referer = request.headers.get('referer') || ''
  const fetchSite = request.headers.get('sec-fetch-site') || ''
  const fromSite = referer.startsWith(`${url.origin}/`)
  const sameSite = !fetchSite || fetchSite === 'same-origin' || fetchSite === 'same-site'

  if (!fromSite || !sameSite || !env.PROMO) {
    return new Response(null, { status: 404 })
  }

  const head = await env.PROMO.head(KEY)
  if (!head) return new Response(null, { status: 404 })

  const total = head.size
  const rangeHeader = request.headers.get('range')
  let offset = 0
  let length = total
  let status = 200
  let contentRange = ''

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
    if (!match || (!match[1] && !match[2])) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${total}` },
      })
    }
    if (!match[1]) {
      const suffix = Math.max(0, Number(match[2]))
      offset = Math.max(0, total - suffix)
      length = total - offset
    } else {
      offset = Number(match[1])
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1
      if (offset >= total || end < offset) {
        return new Response(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${total}` },
        })
      }
      length = end - offset + 1
    }
    status = 206
    contentRange = `bytes ${offset}-${offset + length - 1}/${total}`
  }

  const object = await env.PROMO.get(KEY, { range: { offset, length } })
  if (!object) return new Response(null, { status: 404 })

  const headers = new Headers({
    'Content-Type': 'video/mp4',
    'Content-Length': String(length),
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  })
  if (contentRange) headers.set('Content-Range', contentRange)

  return new Response(request.method === 'HEAD' ? null : object.body, { status, headers })
}

export const HEAD: APIRoute = GET