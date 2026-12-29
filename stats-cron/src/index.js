// 每小时把 GitHub Releases 附件的 download_count 记成快照。
// 只在数值变化时写入新快照，避免空写；GitCode 若返回计数字段也一并记录。

const GITHUB_REPO = 'kkeven0911/Fapiaobox'
const GITHUB_API = `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=100`
const GITCODE_REPO = 'ssssss33/FapiaoBox'
const GITCODE_API = `https://api.gitcode.com/api/v5/repos/${GITCODE_REPO}/releases`

const isInstaller = (name) =>
  /^FapiaoBox-Setup-.*\.exe$/i.test(String(name || ''))

async function recordAsset(env, repo, tag, asset, downloads, now) {
  const last = await env.DB.prepare(
    `SELECT downloads FROM release_snapshots
     WHERE repo = ? AND tag = ? AND asset = ?
     ORDER BY taken_at DESC LIMIT 1`,
  )
    .bind(repo, tag, asset)
    .first()
  if (last && Number(last.downloads) === downloads) return 0
  await env.DB.prepare(
    `INSERT OR REPLACE INTO release_snapshots (repo, tag, asset, downloads, taken_at)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(repo, tag, asset, downloads, now)
    .run()
  return 1
}

async function pollGithub(env, now) {
  const res = await fetch(GITHUB_API, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'FapiaoBox-Stats-Cron',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  })
  if (!res.ok) throw new Error(`GitHub ${res.status}`)
  const releases = await res.json()
  if (!Array.isArray(releases)) throw new Error('GitHub 返回格式异常')
  let written = 0
  for (const rel of releases) {
    const tag = String(rel.tag_name || rel.name || '')
    if (!tag) continue
    for (const asset of rel.assets || []) {
      if (!isInstaller(asset.name)) continue
      const count = Number(asset.download_count) || 0
      written += await recordAsset(env, `github:${GITHUB_REPO}`, tag, asset.name, count, now)
    }
  }
  return written
}

/** GitCode 的计数是否公开不确定：有 downloads/download_count 字段才记，没有就跳过 */
async function pollGitcode(env, now) {
  const res = await fetch(GITCODE_API, {
    headers: { Accept: 'application/json', 'User-Agent': 'FapiaoBox-Stats-Cron' },
  })
  if (!res.ok) return 0
  const releases = await res.json()
  if (!Array.isArray(releases)) return 0
  let written = 0
  for (const rel of releases) {
    const tag = String(rel.tag_name || rel.tag || rel.name || '')
    if (!tag) continue
    for (const asset of rel.assets || []) {
      if (!isInstaller(asset.name)) continue
      const raw = asset.downloads ?? asset.download_count ?? asset.downloadCount
      if (raw === undefined || raw === null) continue
      written += await recordAsset(env, `gitcode:${GITCODE_REPO}`, tag, asset.name, Number(raw) || 0, now)
    }
  }
  return written
}

/** 每日明细保留 1 年，超期清理（隐私说明 4.2 同步写了这条）；完整 IP 只保留 30 天 */
async function pruneOld(env, now) {
  const cutoff = new Date(now + 8 * 60 * 60 * 1000 - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const ipCutoff = now - 30 * 24 * 60 * 60 * 1000
  await env.DB.batch([
    env.DB.prepare('DELETE FROM update_pings WHERE day < ?').bind(cutoff),
    env.DB.prepare('DELETE FROM download_events WHERE day < ?').bind(cutoff),
    env.DB.prepare("UPDATE download_events SET ip = '' WHERE created_at < ? AND ip != ''").bind(ipCutoff),
    // 设备心跳的完整 IP 同样只保留 30 天（last_seen_at 为毫秒时间戳）
    env.DB.prepare("UPDATE update_pings SET ip = '' WHERE last_seen_at < ? AND ip != ''").bind(ipCutoff),
  ])
}

export default {
  async scheduled(event, env, ctx) {
    const now = Date.now()
    ctx.waitUntil(
      Promise.allSettled([pollGithub(env, now), pollGitcode(env, now), pruneOld(env, now)]).then((results) => {
        for (const r of results) {
          if (r.status === 'rejected') console.error('release 快照失败：', r.reason?.message || r.reason)
        }
      }),
    )
  },
}