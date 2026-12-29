export interface DailyPoint {
  day: string
  active: number
  newDevices: number
  downloads: number
  byChannel: Record<string, number>
}

export interface VersionRow {
  version: string
  devices: number
}

export interface DistRow {
  name: string
  n: number
}

export interface DownloadRow {
  id: number
  day: string
  channel: string
  version: string
  createdAt: number
  os: string
  device: string
  browser: string
  country: string
  region: string
  city: string
  referer: string
  ipPrefix: string
  ip: string
}

export interface DeviceDetail {
  installId: string
  version: string
  os: string
  ip: string
  country: string
  region: string
  city: string
  firstSeenAt: number
  lastSeenAt: number
  days: number
  pings: number
  activeToday: boolean
  active7: boolean
  active30: boolean
  retained7: boolean
}

export interface ToolDetailRow {
  id: number
  tool: string
  createdAt: number
  ipHash: string
}

export interface ToolStat {
  total: number
  today: number
  last30: number
  daily: number[]
}

export interface StatsData {
  ok: boolean
  generatedAt: number
  today: string
  active: { today: number; week: number; month: number }
  installs: { total: number; today: number; week: number; month: number }
  retention7d: { base: number; returned: number; pct: number | null }
  downloads: {
    total: number
    all: { webDirect: number; updateGitcode: number; updateGithub: number }
    last30: { total: number; webDirect: number; updateGitcode: number; updateGithub: number }
    githubReleases: {
      trackedSince: number | null
      totalKnown: number
      trackedDelta: number
      assets: { repo: string; tag: string; asset: string; downloads: number; trackedDelta: number }[]
    }
  }
  daily: DailyPoint[]
  versions: VersionRow[]
  siteTools: { merge: ToolStat; xml: ToolStat }
  downloadDetails: {
    recent: DownloadRow[]
    byOs: DistRow[]
    byDevice: DistRow[]
    byBrowser: DistRow[]
    byCountry: DistRow[]
    bySource: DistRow[]
  }
  deviceDetails: DeviceDetail[]
  toolDetails: { recent: ToolDetailRow[] }
}