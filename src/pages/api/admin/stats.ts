// 后台统计汇总：校验管理员 Cookie 后，从 D1 汇总活跃设备、下载、版本分布、留存、下载明细。

import type { APIRoute } from 'astro'
import { env } from '../../../lib/env'
import { json, dayKey } from '../../../lib/stats'
import { requireAdmin } from '../../../lib/admin-auth'

export const prerender = false

const DAY_MS = 24 * 60 * 60 * 1000

function daysBetween(fromKey, count) {
  // 生成含当天在内的连续日期（从 count-1 天前到今天）
  const out = []
  const end = Date.parse(`${fromKey}T00:00:00Z`)
  for (let i = count - 1; i >= 0; i--) {
    out.push(new Date(end - i * DAY_MS).toISOString().slice(0, 10))
  }
  return out
}

export const GET: APIRoute = async ({ request }) => {
  const auth = await requireAdmin(request, env)
  if (!auth.ok) return json({ ok: false, error: auth.error }, auth.status)

  const now = Date.now()
  const today = dayKey(now)
  const start7 = dayKey(now - 6 * DAY_MS)
  const start30 = dayKey(now - 29 * DAY_MS)
  const prev7Start = dayKey(now - 13 * DAY_MS)
  const prev7End = start7
  const todayStartMs = Date.parse(`${today}T00:00:00+08:00`)
  const start30Ms = Date.parse(`${start30}T00:00:00+08:00`)

  const db = env.DB
  try {
    const [
      activeToday,
      active7,
      active30,
      installsTotal,
      installsToday,
      installs7,
      installs30,
      activeByDay,
      newByDay,
      downloadsAll,
      downloads30,
      dailyDownloads,
      versions,
      retentionBaseRow,
      retentionBackRow,
      snapshots,
      mergeTotal,
      mergeToday,
      merge30,
      mergeDaily,
      xmlTotal,
      xmlToday,
      xml30,
      xmlDaily,
    ] = await Promise.all([
      db.prepare('SELECT COUNT(DISTINCT install_id) AS n FROM update_pings WHERE day = ?').bind(today).first(),
      db.prepare('SELECT COUNT(DISTINCT install_id) AS n FROM update_pings WHERE day >= ?').bind(start7).first(),
      db.prepare('SELECT COUNT(DISTINCT install_id) AS n FROM update_pings WHERE day >= ?').bind(start30).first(),
      db.prepare('SELECT COUNT(DISTINCT install_id) AS n FROM update_pings').first(),
      db
        .prepare(
          `SELECT COUNT(*) AS n FROM (
             SELECT install_id, MIN(day) AS first_day FROM update_pings GROUP BY install_id
           ) WHERE first_day = ?`,
        )
        .bind(today)
        .first(),
      db
        .prepare(
          `SELECT COUNT(*) AS n FROM (
             SELECT install_id, MIN(day) AS first_day FROM update_pings GROUP BY install_id
           ) WHERE first_day >= ?`,
        )
        .bind(start7)
        .first(),
      db
        .prepare(
          `SELECT COUNT(*) AS n FROM (
             SELECT install_id, MIN(day) AS first_day FROM update_pings GROUP BY install_id
           ) WHERE first_day >= ?`,
        )
        .bind(start30)
        .first(),
      db
        .prepare('SELECT day, COUNT(DISTINCT install_id) AS n FROM update_pings WHERE day >= ? GROUP BY day')
        .bind(start30)
        .all(),
      db
        .prepare(
          `SELECT first_day AS day, COUNT(*) AS n FROM (
             SELECT install_id, MIN(day) AS first_day FROM update_pings GROUP BY install_id
           ) WHERE first_day >= ? GROUP BY first_day`,
        )
        .bind(start30)
        .all(),
      db.prepare('SELECT channel, COUNT(*) AS n FROM download_events GROUP BY channel').all(),
      db
        .prepare('SELECT channel, COUNT(*) AS n FROM download_events WHERE day >= ? GROUP BY channel')
        .bind(start30)
        .all(),
      db
        .prepare('SELECT day, channel, COUNT(*) AS n FROM download_events WHERE day >= ? GROUP BY day, channel')
        .bind(start30)
        .all(),
      db
        .prepare(
          `SELECT version, COUNT(DISTINCT install_id) AS devices FROM update_pings
           WHERE day >= ? AND version != '' GROUP BY version ORDER BY devices DESC LIMIT 30`,
        )
        .bind(start7)
        .all(),
      db
        .prepare('SELECT COUNT(DISTINCT install_id) AS n FROM update_pings WHERE day >= ?')
        .bind(start7)
        .first(),
      db
        .prepare(
          `SELECT COUNT(*) AS n FROM (
             SELECT DISTINCT install_id FROM update_pings WHERE day >= ?
           ) cur
           WHERE EXISTS (
             SELECT 1 FROM update_pings p
             WHERE p.install_id = cur.install_id AND p.day >= ? AND p.day < ?
           )`,
        )
        .bind(start7, prev7Start, prev7End)
        .first(),
      db
        .prepare(
          `SELECT repo, tag, asset, COUNT(*) AS samples,
                  MIN(taken_at) AS first_at, MAX(taken_at) AS last_at,
                  MIN(downloads) AS first_d, MAX(downloads) AS last_d
           FROM release_snapshots GROUP BY repo, tag, asset`,
        )
        .all(),
      db.prepare('SELECT COUNT(*) AS n FROM merges').first(),
      db.prepare('SELECT COUNT(*) AS n FROM merges WHERE created_at >= ?').bind(todayStartMs).first(),
      db.prepare('SELECT COUNT(*) AS n FROM merges WHERE created_at >= ?').bind(start30Ms).first(),
      db
        .prepare(
          `SELECT date((created_at + 28800000) / 1000, 'unixepoch') AS day, COUNT(*) AS n
           FROM merges WHERE created_at >= ? GROUP BY day`,
        )
        .bind(start30Ms)
        .all(),
      db.prepare('SELECT COUNT(*) AS n FROM xml_uses').first(),
      db.prepare('SELECT COUNT(*) AS n FROM xml_uses WHERE created_at >= ?').bind(todayStartMs).first(),
      db.prepare('SELECT COUNT(*) AS n FROM xml_uses WHERE created_at >= ?').bind(start30Ms).first(),
      db
        .prepare(
          `SELECT date((created_at + 28800000) / 1000, 'unixepoch') AS day, COUNT(*) AS n
           FROM xml_uses WHERE created_at >= ? GROUP BY day`,
        )
        .bind(start30Ms)
        .all(),
    ])

    const activeMap = new Map((activeByDay.results || []).map((r) => [r.day, Number(r.n || 0)]))
    const newMap = new Map((newByDay.results || []).map((r) => [r.day, Number(r.n || 0)]))
    const downloadMap = new Map()
    for (const r of dailyDownloads.results || []) {
      const key = `${r.day}|${r.channel}`
      downloadMap.set(key, Number(r.n || 0))
    }
    const dayList = daysBetween(today, 30)
    const channels = ['web-direct', 'update-gitcode', 'update-github']
    const daily = dayList.map((day) => {
      const byChannel = {}
      let total = 0
      for (const c of channels) {
        const n = downloadMap.get(`${day}|${c}`) || 0
        byChannel[c] = n
        total += n
      }
      return { day, active: activeMap.get(day) || 0, newDevices: newMap.get(day) || 0, downloads: total, byChannel }
    })

    const channelMap = (rows) => {
      const m = {}
      for (const r of rows || []) m[r.channel] = Number(r.n || 0)
      return m
    }
    const allByChannel = channelMap(downloadsAll.results)
    const last30ByChannel = channelMap(downloads30.results)
    const sum = (m) => Object.values(m).reduce((a, b) => a + b, 0)

    const retentionTotal = Number(retentionBaseRow?.n || 0)
    const retentionBack = Number(retentionBackRow?.n || 0)

    const [recentRows, osRows, deviceRows, browserRows, countryRows, sourceRows] = await Promise.all([
      db
        .prepare(
          `SELECT id, day, channel, version, created_at, os, device, browser, country, region, city, referer, ip_prefix, ip
           FROM download_events ORDER BY created_at DESC LIMIT 50`,
        )
        .all(),
      db
        .prepare(
          `SELECT COALESCE(NULLIF(os, ''), '未知') AS name, COUNT(*) AS n
           FROM download_events GROUP BY name ORDER BY n DESC LIMIT 10`,
        )
        .all(),
      db
        .prepare(
          `SELECT COALESCE(NULLIF(device, ''), '未知') AS name, COUNT(*) AS n
           FROM download_events GROUP BY name ORDER BY n DESC LIMIT 10`,
        )
        .all(),
      db
        .prepare(
          `SELECT COALESCE(NULLIF(browser, ''), '未知') AS name, COUNT(*) AS n
           FROM download_events GROUP BY name ORDER BY n DESC LIMIT 10`,
        )
        .all(),
      db
        .prepare(
          `SELECT COALESCE(NULLIF(country, ''), '未知') AS name, COUNT(*) AS n
           FROM download_events GROUP BY name ORDER BY n DESC LIMIT 10`,
        )
        .all(),
      db
        .prepare(
          `SELECT COALESCE(NULLIF(referer, ''), '直接访问') AS name, COUNT(*) AS n
           FROM download_events GROUP BY name ORDER BY n DESC LIMIT 10`,
        )
        .all(),
    ])
    const [pingDeviceRows, mergeRecentRows, xmlRecentRows] = await Promise.all([
      db
        .prepare(
          `SELECT d.install_id, d.version, d.os, d.ip, d.country, d.region, d.city, d.last_seen_at,
                  (SELECT MIN(x.first_seen_at) FROM update_pings x WHERE x.install_id = d.install_id) AS first_seen_at,
                  (SELECT COUNT(*) FROM update_pings x WHERE x.install_id = d.install_id) AS days,
                  (SELECT COALESCE(SUM(x.pings), 0) FROM update_pings x WHERE x.install_id = d.install_id) AS pings,
                  (SELECT COUNT(*) FROM update_pings x WHERE x.install_id = d.install_id AND x.day = ?) AS active_today,
                  (SELECT COUNT(*) FROM update_pings x WHERE x.install_id = d.install_id AND x.day >= ?) AS active_7,
                  (SELECT COUNT(*) FROM update_pings x WHERE x.install_id = d.install_id AND x.day >= ?) AS active_30,
                  (SELECT COUNT(*) FROM update_pings x WHERE x.install_id = d.install_id AND x.day >= ? AND x.day < ?) AS prev_7
           FROM update_pings d
           WHERE d.rowid = (
             SELECT x.rowid FROM update_pings x WHERE x.install_id = d.install_id
             ORDER BY x.last_seen_at DESC, x.rowid DESC LIMIT 1
           )
           ORDER BY d.last_seen_at DESC LIMIT 200`,
        )
        .bind(today, start7, start30, prev7Start, prev7End)
        .all(),
      db.prepare('SELECT id, created_at, ip_hash FROM merges ORDER BY created_at DESC LIMIT 50').all(),
      db.prepare('SELECT id, created_at, ip_hash FROM xml_uses ORDER BY created_at DESC LIMIT 50').all(),
    ])
    const dist = (rows) => (rows.results || []).map((r) => ({ name: String(r.name || '未知'), n: Number(r.n || 0) }))

    const snapRows = snapshots.results || []
    let ghTotal = 0
    let ghDelta = 0
    let ghTrackedSince = 0
    for (const r of snapRows) {
      ghTotal += Number(r.last_d || 0)
      ghDelta += Number(r.last_d || 0) - Number(r.first_d || 0)
      const t = Number(r.first_at || 0)
      if (t && (!ghTrackedSince || t < ghTrackedSince)) ghTrackedSince = t
    }

    return json({
      ok: true,
      generatedAt: now,
      today,
      active: {
        today: Number(activeToday?.n || 0),
        week: Number(active7?.n || 0),
        month: Number(active30?.n || 0),
      },
      installs: {
        total: Number(installsTotal?.n || 0),
        today: Number(installsToday?.n || 0),
        week: Number(installs7?.n || 0),
        month: Number(installs30?.n || 0),
      },
      retention7d: {
        base: retentionTotal,
        returned: retentionBack,
        pct: retentionTotal ? Math.round((retentionBack / retentionTotal) * 1000) / 10 : null,
      },
      downloads: {
        total: sum(allByChannel),
        all: {
          webDirect: allByChannel['web-direct'] || 0,
          updateGitcode: allByChannel['update-gitcode'] || 0,
          updateGithub: allByChannel['update-github'] || 0,
        },
        last30: {
          total: sum(last30ByChannel),
          webDirect: last30ByChannel['web-direct'] || 0,
          updateGitcode: last30ByChannel['update-gitcode'] || 0,
          updateGithub: last30ByChannel['update-github'] || 0,
        },
        githubReleases: {
          trackedSince: ghTrackedSince || null,
          totalKnown: ghTotal,
          trackedDelta: ghDelta,
          assets: snapRows
            .map((r) => ({
              repo: r.repo,
              tag: r.tag,
              asset: r.asset,
              downloads: Number(r.last_d || 0),
              trackedDelta: Number(r.last_d || 0) - Number(r.first_d || 0),
            }))
            .sort((a, b) => b.downloads - a.downloads),
        },
      },
      daily,
      versions: (versions.results || []).map((r) => ({
        version: r.version,
        devices: Number(r.devices || 0),
      })),
      siteTools: {
        merge: {
          total: Number(mergeTotal?.n || 0),
          today: Number(mergeToday?.n || 0),
          last30: Number(merge30?.n || 0),
          daily: dayList.map((day) => Number((mergeDaily.results || []).find((r) => r.day === day)?.n || 0)),
        },
        xml: {
          total: Number(xmlTotal?.n || 0),
          today: Number(xmlToday?.n || 0),
          last30: Number(xml30?.n || 0),
          daily: dayList.map((day) => Number((xmlDaily.results || []).find((r) => r.day === day)?.n || 0)),
        },
      },
      downloadDetails: {
        recent: (recentRows.results || []).map((r) => ({
          id: Number(r.id),
          day: r.day,
          channel: r.channel,
          version: r.version,
          createdAt: Number(r.created_at),
          os: r.os || '',
          device: r.device || '',
          browser: r.browser || '',
          country: r.country || '',
          region: r.region || '',
          city: r.city || '',
          referer: r.referer || '',
          ipPrefix: r.ip_prefix || '',
          ip: r.ip || '',
        })),
        byOs: dist(osRows),
        byDevice: dist(deviceRows),
        byBrowser: dist(browserRows),
        byCountry: dist(countryRows),
        bySource: dist(sourceRows),
      },
      deviceDetails: (pingDeviceRows.results || []).map((r) => ({
        installId: r.install_id,
        version: r.version || '',
        os: r.os || '',
        ip: r.ip || '',
        country: r.country || '',
        region: r.region || '',
        city: r.city || '',
        firstSeenAt: Number(r.first_seen_at || 0),
        lastSeenAt: Number(r.last_seen_at || 0),
        days: Number(r.days || 0),
        pings: Number(r.pings || 0),
        activeToday: Number(r.active_today || 0) > 0,
        active7: Number(r.active_7 || 0) > 0,
        active30: Number(r.active_30 || 0) > 0,
        retained7: Number(r.active_7 || 0) > 0 && Number(r.prev_7 || 0) > 0,
      })),
      toolDetails: {
        recent: [
          ...(mergeRecentRows.results || []).map((r) => ({
            id: Number(r.id),
            tool: 'merge',
            createdAt: Number(r.created_at),
            ipHash: String(r.ip_hash || '').slice(0, 12),
          })),
          ...(xmlRecentRows.results || []).map((r) => ({
            id: Number(r.id),
            tool: 'xml',
            createdAt: Number(r.created_at),
            ipHash: String(r.ip_hash || '').slice(0, 12),
          })),
        ]
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, 60),
      },
    })
  } catch (e) {
    return json({ ok: false, error: '统计查询失败' }, 500)
  }
}