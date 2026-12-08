// 在线合并页的匿名使用计数。
// 只存「某天某个 IP+UA 的哈希」和时间，不存原始 IP、不接触发票内容。

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })

async function digest(text) {
  const bytes = new TextEncoder().encode(text)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function total(env) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM merges').first()
  return Number(row?.n || 0)
}

export async function onRequestGet({ env }) {
  try {
    return json({ count: await total(env) })
  } catch {
    return json({ count: null }, 500)
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const ip = request.headers.get('cf-connecting-ip') || ''
    const ua = request.headers.get('user-agent') || ''
    const day = new Date().toISOString().slice(0, 10)
    const ipHash = (await digest(`${ip}|${ua}|${day}|fapiaobox-merge`)).slice(0, 32)

    // 同一浏览器一小时最多记 6 次，挡住刷新和简单刷量
    const hourAgo = Date.now() - 60 * 60 * 1000
    const recent = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM merges WHERE ip_hash = ? AND created_at > ?',
    )
      .bind(ipHash, hourAgo)
      .first()

    if (Number(recent?.n || 0) < 6) {
      await env.DB.prepare('INSERT INTO merges (created_at, ip_hash) VALUES (?, ?)')
        .bind(Date.now(), ipHash)
        .run()
    }

    return json({ count: await total(env) })
  } catch {
    return json({ count: null }, 500)
  }
}
