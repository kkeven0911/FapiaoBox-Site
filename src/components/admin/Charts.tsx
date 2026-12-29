import type { DailyPoint } from './types'
import { Empty } from './ui'

const W = 720

function GridY({
  niceMax,
  y,
  padL,
  padR,
  height,
}: {
  niceMax: number
  y: (v: number) => number
  padL: number
  padR: number
  height: number
}) {
  return (
    <>
      {[0, 0.5, 1].map((f) => {
        const val = Math.round(niceMax * f)
        const yy = y(val)
        return (
          <g key={f}>
            <line x1={padL} x2={W - padR} y1={yy} y2={yy} stroke="#e2e8f0" strokeWidth="1" />
            <text x={padL - 6} y={yy + 3} textAnchor="end" fontSize="10" fill="#5b6673">
              {val}
            </text>
          </g>
        )
      })}
    </>
  )
}

function XLabels({ daily, padL, width, height }: { daily: DailyPoint[]; padL: number; width: number; height: number }) {
  const step = width / daily.length
  return (
    <>
      {daily.map((d, i) => {
        if (i % 5 !== 0 && i !== daily.length - 1) return null
        const cx = padL + step * i + step / 2
        return (
          <text key={d.day} x={cx} y={height - 8} textAnchor="middle" fontSize="10" fill="#5b6673">
            {d.day.slice(5)}
          </text>
        )
      })}
    </>
  )
}

export function ActivityChart({ daily }: { daily: DailyPoint[] }) {
  if (!daily.length || daily.every((x) => !x.active && !x.newDevices)) {
    return <Empty>还没有活跃数据。桌面端统计上线后开始累计。</Empty>
  }

  const H = 220
  const padL = 34
  const padR = 10
  const padT = 12
  const padB = 26
  const iw = W - padL - padR
  const ih = H - padT - padB
  const max = Math.max(1, ...daily.map((x) => Math.max(x.active, x.newDevices)))
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4
  const y = (v: number) => padT + ih - (v / niceMax) * ih
  const step = iw / daily.length
  const barW = Math.max(3, step * 0.56)

  const points = daily.map((d, i) => {
    const cx = padL + step * i + step / 2
    return { cx, cy: y(d.newDevices), d, i }
  })
  const polyline = points.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="近 30 天活跃与新增设备趋势" className="h-auto w-full">
      <GridY niceMax={niceMax} y={y} padL={padL} padR={padR} height={H} />
      {daily.map((d, i) => {
        if (d.active <= 0) return null
        const cx = padL + step * i + step / 2
        const barH = (d.active / niceMax) * ih
        return (
          <rect
            key={d.day}
            x={cx - barW / 2}
            y={padT + ih - barH}
            width={barW}
            height={barH}
            rx="2"
            fill="#0958d9"
            opacity="0.85"
          />
        )
      })}
      <polyline points={polyline} fill="none" stroke="#047857" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p) =>
        p.d.newDevices > 0 ? <circle key={p.d.day} cx={p.cx} cy={p.cy} r="2.2" fill="#047857" /> : null,
      )}
      <XLabels daily={daily} padL={padL} width={iw} height={H} />
      {daily.map((d, i) => (
        <rect
          key={`hover-${d.day}`}
          x={padL + step * i}
          y={padT}
          width={step}
          height={ih}
          fill="transparent"
        >
          <title>{`${d.day.slice(5)} 活跃 ${d.active} 新增 ${d.newDevices}`}</title>
        </rect>
      ))}
    </svg>
  )
}

export function ToolsChart({
  daily,
  mergeDaily,
  xmlDaily,
}: {
  daily: DailyPoint[]
  mergeDaily: number[]
  xmlDaily: number[]
}) {
  if (!daily.length || daily.every((_, i) => !(mergeDaily[i] || 0) && !(xmlDaily[i] || 0))) {
    return <Empty>还没有工具使用记录。</Empty>
  }

  const H = 170
  const padL = 34
  const padR = 10
  const padT = 12
  const padB = 26
  const iw = W - padL - padR
  const ih = H - padT - padB
  const max = Math.max(1, ...mergeDaily, ...xmlDaily)
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4
  const y = (v: number) => padT + ih - (v / niceMax) * ih
  const step = iw / daily.length
  const barW = Math.max(3, step * 0.56)

  const points = daily.map((d, i) => {
    const cx = padL + step * i + step / 2
    return { cx, cy: y(xmlDaily[i] || 0), d, i, mv: mergeDaily[i] || 0, xv: xmlDaily[i] || 0 }
  })
  const polyline = points.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="近 30 天网站工具使用趋势" className="h-auto w-full">
      <GridY niceMax={niceMax} y={y} padL={padL} padR={padR} height={H} />
      {points.map((p) => {
        if (p.mv <= 0) return null
        const h = (p.mv / niceMax) * ih
        return (
          <rect
            key={`bar-${p.d.day}`}
            x={p.cx - barW / 2}
            y={padT + ih - h}
            width={barW}
            height={h}
            rx="2"
            fill="#0958d9"
            opacity="0.85"
          />
        )
      })}
      <polyline points={polyline} fill="none" stroke="#047857" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p) =>
        p.xv > 0 ? <circle key={`dot-${p.d.day}`} cx={p.cx} cy={p.cy} r="2.2" fill="#047857" /> : null,
      )}
      <XLabels daily={daily} padL={padL} width={iw} height={H} />
      {points.map((p) => (
        <rect key={`hover-${p.d.day}`} x={padL + step * p.i} y={padT} width={step} height={ih} fill="transparent">
          <title>{`${p.d.day.slice(5)} 合并 ${p.mv} / XML ${p.xv}`}</title>
        </rect>
      ))}
    </svg>
  )
}