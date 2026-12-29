import type { ReactNode } from 'react'
import type {
  DeviceDetail,
  DistRow,
  DownloadRow,
  StatsData,
  ToolDetailRow,
  ToolStat,
  VersionRow,
} from './types'
import {
  Badge,
  Card,
  Empty,
  Legend,
  Panel,
} from './ui'
import { ActivityChart, ToolsChart } from './Charts'
import {
  channelLabel,
  countryLabel,
  deviceLabel,
  deviceState,
  fmt,
  formatFull,
  formatShort,
  formatTime,
  placeText,
  toolLabel,
} from './format'
import { Activity, Download, RefreshCcw, UserPlus } from 'lucide-react'

const th = 'whitespace-nowrap px-3 pb-2.5 text-left text-[11.5px] font-semibold tracking-[0.04em] text-faint'
const td = 'border-t border-border px-3 py-2.5 align-middle'
const tdNum = `${td} text-right tabular-nums`

export function KpiCards({ data }: { data: StatsData }) {
  const ret = data.retention7d
  const items: { label: string; value: string; icon: ReactNode; sub: ReactNode }[] = [
    {
      label: '近 7 天活跃设备',
      value: fmt(data.active.week),
      icon: <Activity size={15} />,
      sub: (
        <>
          <span>今日 <b className="text-ink">{fmt(data.active.today)}</b></span>
          <span>近 30 天 <b className="text-ink">{fmt(data.active.month)}</b></span>
        </>
      ),
    },
    {
      label: '累计安装设备',
      value: fmt(data.installs.total),
      icon: <UserPlus size={15} />,
      sub: (
        <>
          <span>今日新增 <b className="text-ink">{fmt(data.installs.today)}</b></span>
          <span>近 7 天 <b className="text-ink">{fmt(data.installs.week)}</b></span>
          <span>近 30 天 <b className="text-ink">{fmt(data.installs.month)}</b></span>
        </>
      ),
    },
    {
      label: '近 30 天下载',
      value: fmt(data.downloads.last30.total),
      icon: <Download size={15} />,
      sub: (
        <>
          <span>官网直链 <b className="text-ink">{fmt(data.downloads.last30.webDirect)}</b></span>
          <span>自动更新 <b className="text-ink">{fmt(data.downloads.last30.updateGitcode + data.downloads.last30.updateGithub)}</b></span>
        </>
      ),
    },
    {
      label: '7 日留存率',
      value: ret.pct == null ? '—' : `${ret.pct}%`,
      icon: <RefreshCcw size={15} />,
      sub: (
        <>
          <span>本周活跃 <b className="text-ink">{fmt(ret.base)}</b></span>
          <span>其中上周也活跃 <b className="text-ink">{fmt(ret.returned)}</b></span>
        </>
      ),
    },
  ]

  return (
    <div className="grid grid-cols-4 gap-4 max-[1000px]:grid-cols-2 max-[600px]:grid-cols-1">
      {items.map((item) => (
        <Card key={item.label}>
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <span className="text-primary">{item.icon}</span>
            {item.label}
          </div>
          <div className="mt-2 text-[30px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">{item.value}</div>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-faint">{item.sub}</div>
        </Card>
      ))}
    </div>
  )
}

export function ActivityPanel({ daily }: { daily: StatsData['daily'] }) {
  return (
    <Panel title="近 30 天活跃与新增" extra={<Legend items={[{ label: '活跃设备', color: '#0958d9' }, { label: '新增设备', color: '#047857' }]} />}>
      <ActivityChart daily={daily} />
    </Panel>
  )
}

function ToolStatBlock({ label, color, stat }: { label: string; color: string; stat: ToolStat }) {
  return (
    <div className="rounded-lg border border-border bg-bg p-4">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted">
        <i className="h-2.5 w-2.5 rounded-full" style={{ background: color }}></i>
        {label}
      </div>
      <div className="mt-2 text-[26px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">{fmt(stat.total)}</div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-faint">
        <span>今日 <b className="text-ink">{fmt(stat.today)}</b></span>
        <span>近 30 天 <b className="text-ink">{fmt(stat.last30)}</b></span>
      </div>
    </div>
  )
}

export function ToolsPanel({ siteTools, daily }: { siteTools: StatsData['siteTools']; daily: StatsData['daily'] }) {
  const merge = siteTools?.merge || { total: 0, today: 0, last30: 0, daily: [] }
  const xml = siteTools?.xml || { total: 0, today: 0, last30: 0, daily: [] }
  return (
    <Panel
      title="网站工具使用"
      extra={<Legend items={[{ label: '在线合并', color: '#0958d9' }, { label: 'XML 阅读器', color: '#047857' }]} />}
    >
      <div className="grid grid-cols-2 gap-4 max-[600px]:grid-cols-1">
        <ToolStatBlock label="在线发票合并" color="#0958d9" stat={merge} />
        <ToolStatBlock label="XML 发票阅读器" color="#047857" stat={xml} />
      </div>
      <div className="mt-5">
        <ToolsChart daily={daily} mergeDaily={merge.daily} xmlDaily={xml.daily} />
      </div>
    </Panel>
  )
}

function ShareBar({ value, max, pct }: { value: number; max: number; pct: number }) {
  return (
    <div className="flex min-w-[110px] items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg-soft">
        <div className="h-full rounded-full bg-primary" style={{ width: `${max > 0 ? Math.round((value / max) * 100) : 0}%` }}></div>
      </div>
      <span className="w-9 text-right text-xs text-muted tabular-nums">{pct}%</span>
    </div>
  )
}

export function DownloadsPanel({ downloads }: { downloads: StatsData['downloads'] }) {
  const all = downloads.all || { webDirect: 0, updateGitcode: 0, updateGithub: 0 }
  const last30 = downloads.last30 || { total: 0, webDirect: 0, updateGitcode: 0, updateGithub: 0 }
  const rows: [string, keyof typeof all, string][] = [
    ['官网直链（R2）', 'webDirect', '手动下载'],
    ['应用内更新（GitCode）', 'updateGitcode', '自动更新'],
    ['应用内更新（GitHub）', 'updateGithub', '自动更新'],
  ]
  const max = Math.max(1, ...rows.map((r) => all[r[1]] || 0))
  const gh = downloads.githubReleases || { trackedSince: null, totalKnown: 0, trackedDelta: 0, assets: [] }
  return (
    <Panel title="下载渠道">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>渠道</th>
              <th className={`${th} text-right`}>累计</th>
              <th className={`${th} text-right`}>近 30 天</th>
              <th className={th}>占比</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, key, kind]) => {
              const total = all[key] || 0
              const pct = downloads.total ? Math.round((total / downloads.total) * 100) : 0
              return (
                <tr key={key}>
                  <td className={td}>
                    {label} <Badge className="ml-1.5 align-[1px]">{kind}</Badge>
                  </td>
                  <td className={tdNum}>{fmt(total)}</td>
                  <td className={tdNum}>{fmt(last30[key] || 0)}</td>
                  <td className={td}>
                    <ShareBar value={total} max={max} pct={pct} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-faint">
        <span>GitHub Releases 累计 <b className="text-ink">{fmt(gh.totalKnown)}</b></span>
        <span>统计上线后新增 <b className="text-ink">{fmt(gh.trackedDelta)}</b></span>
      </div>
      {gh.trackedSince ? (
        <div className="mt-1 text-xs text-faint">快照始于 {formatFull(gh.trackedSince)}</div>
      ) : null}
    </Panel>
  )
}

export function VersionsPanel({ versions }: { versions: VersionRow[] }) {
  if (!versions.length) return <Panel title="版本分布" extra={<Badge>近 7 天活跃设备</Badge>}><Empty>暂无版本数据</Empty></Panel>
  const max = Math.max(1, ...versions.map((v) => v.devices))
  const total = versions.reduce((s, v) => s + v.devices, 0)
  return (
    <Panel title="版本分布" extra={<Badge>近 7 天活跃设备</Badge>}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>版本</th>
              <th className={`${th} text-right`}>活跃设备</th>
              <th className={th}>占比</th>
            </tr>
          </thead>
          <tbody>
            {versions.slice(0, 10).map((v) => (
              <tr key={v.version}>
                <td className={`${td} font-mono`}>v{v.version}</td>
                <td className={tdNum}>{fmt(v.devices)}</td>
                <td className={td}>
                  <ShareBar value={v.devices} max={max} pct={total ? Math.round((v.devices / total) * 100) : 0} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function DistBlock({ title, list, formatName }: { title: string; list: DistRow[]; formatName?: (name: string) => string }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold text-ink">{title}</h3>
      <div className="grid gap-1.5 text-xs">
        {list.length ? (
          list.slice(0, 5).map((it) => {
            const name = formatName ? formatName(it.name) : it.name
            return (
              <div key={it.name} className="flex items-center justify-between gap-2">
                <span className="truncate text-muted" title={name}>{name}</span>
                <b className="flex-none text-ink tabular-nums">{fmt(it.n)}</b>
              </div>
            )
          })
        ) : (
          <div className="text-faint">暂无</div>
        )}
      </div>
    </div>
  )
}

const smallTd = 'border-t border-border px-2.5 py-2 whitespace-nowrap text-[12px] text-muted'
const smallTh = 'whitespace-nowrap px-2.5 pb-2 text-left text-[11px] font-semibold tracking-[0.03em] text-faint'

export function DownloadDetailsPanel({ details }: { details: StatsData['downloadDetails'] }) {
  const rows = details?.recent || []
  return (
    <Panel title="下载明细" extra={<Badge>最近 50 条，完整 IP 保留 30 天</Badge>}>
      <div className="grid grid-cols-5 gap-4 rounded-lg border border-border bg-bg p-4 max-[1000px]:grid-cols-3 max-[700px]:grid-cols-2">
        <DistBlock title="系统" list={details?.byOs || []} />
        <DistBlock title="设备类型" list={details?.byDevice || []} formatName={(n) => deviceLabel[n] || n} />
        <DistBlock title="浏览器" list={details?.byBrowser || []} />
        <DistBlock title="地区" list={details?.byCountry || []} formatName={countryLabel} />
        <DistBlock title="来源页" list={details?.bySource || []} />
      </div>

      <div className="mt-4 overflow-x-auto">
        {rows.length ? (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                {['时间', '渠道', '版本', '系统', '设备', '浏览器', '地区', '来源页', 'IP（保留 30 天）'].map((h) => (
                  <th key={h} className={smallTh}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r: DownloadRow) => {
                const place = placeText(r) || '未知'
                const source = r.referer || '直接访问'
                return (
                  <tr key={r.id} className="hover:bg-surface-hover">
                    <td className={smallTd} title={formatFull(r.createdAt)}>
                      {new Date(r.createdAt).toLocaleString('zh-CN', {
                        hour12: false,
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className={smallTd}>{channelLabel[r.channel] || r.channel}</td>
                    <td className={`${smallTd} font-mono`}>v{r.version}</td>
                    <td className={smallTd}>{r.os || '未知'}</td>
                    <td className={smallTd}>{deviceLabel[r.device] || r.device || '未知'}</td>
                    <td className={smallTd}>{r.browser || '未知'}</td>
                    <td className={`${smallTd} max-w-[140px] truncate`} title={place}>{place}</td>
                    <td className={`${smallTd} max-w-[160px] truncate`} title={source}>{source}</td>
                    <td className={smallTd} title={r.ipPrefix ? `网段 ${r.ipPrefix}` : undefined}>
                      {r.ip || (r.ipPrefix ? '已清除' : '未记录')}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <Empty>还没有下载明细。</Empty>
        )}
      </div>
    </Panel>
  )
}

export function DeviceDetailsPanel({ rows }: { rows: DeviceDetail[] }) {
  return (
    <Panel title="设备明细" extra={<Badge>最近 200 台，按最近活跃排序</Badge>}>
      {rows.length ? (
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr>
                {['最近活跃', '安装标识', '版本', '系统', 'IP（保留 30 天）', '地区', '首次活跃', '活跃天数', '心跳次数', '状态', '7 日留存'].map((h) => (
                  <th key={h} className={smallTh}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const place = placeText(r) || '未知'
                return (
                  <tr key={r.installId} className="hover:bg-surface-hover">
                    <td className={smallTd} title={formatFull(r.lastSeenAt)}>{formatShort(r.lastSeenAt)}</td>
                    <td className={`${smallTd} max-w-[180px] truncate font-mono`} title={r.installId}>{r.installId}</td>
                    <td className={`${smallTd} font-mono`}>v{r.version || '—'}</td>
                    <td className={smallTd}>{r.os || 'Windows'}</td>
                    <td className={smallTd}>{r.ip || (r.country || r.region || r.city ? '已清除' : '未记录')}</td>
                    <td className={`${smallTd} max-w-[160px] truncate`} title={place}>{place}</td>
                    <td className={smallTd} title={formatFull(r.firstSeenAt)}>{formatShort(r.firstSeenAt)}</td>
                    <td className={smallTd}>{fmt(r.days)}</td>
                    <td className={smallTd}>{fmt(r.pings)}</td>
                    <td className={smallTd}>{deviceState(r)}</td>
                    <td className={smallTd}>{r.retained7 ? '是' : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>还没有设备明细。桌面端新版本开始上报后出现。</Empty>
      )}
    </Panel>
  )
}

export function ToolDetailsPanel({ rows }: { rows: ToolDetailRow[] }) {
  return (
    <Panel title="工具使用明细" extra={<Badge>最近 60 条</Badge>}>
      {rows.length ? (
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-surface">
              <tr>
                {['时间', '工具', '匿名标识（哈希前 12 位）'].map((h) => (
                  <th key={h} className={smallTh}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.tool}-${r.id}`} className="hover:bg-surface-hover">
                  <td className={smallTd} title={formatTime(r.createdAt)}>{formatTime(r.createdAt)}</td>
                  <td className={smallTd}>{toolLabel[r.tool] || r.tool}</td>
                  <td className={`${smallTd} font-mono`}>{r.ipHash || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>还没有工具使用明细。</Empty>
      )}
    </Panel>
  )
}