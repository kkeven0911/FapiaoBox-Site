import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Loader2, LockKeyhole, LogOut, RefreshCw } from 'lucide-react'
import type { StatsData } from './types'
import { Button, Input, Panel } from './ui'
import {
  ActivityPanel,
  DeviceDetailsPanel,
  DownloadDetailsPanel,
  DownloadsPanel,
  KpiCards,
  ToolDetailsPanel,
  ToolsPanel,
  VersionsPanel,
} from './AdminSections'

type View = 'loading' | 'login' | 'dash'

function LoginView({
  message,
  onLogin,
  submitting,
}: {
  message: string
  onLogin: (username: string, password: string) => Promise<void>
  submitting: boolean
}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(message)

  useEffect(() => setError(message), [message])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    await onLogin(username, password)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <form
        className="w-[min(380px,100%)] rounded-2xl border border-border bg-surface p-8 shadow-[var(--shadow-lg)]"
        onSubmit={submit}
      >
        <div className="mb-6 flex items-center gap-2.5 text-xs font-semibold tracking-[0.08em] text-primary uppercase">
          <LockKeyhole size={15} />
          发票匣子
        </div>
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">统计后台</h1>
        <p className="mt-1.5 text-sm text-muted">发票匣子官网内部使用</p>

        <label className="mt-6 block text-[13px] font-medium text-muted">
          <span>账号</span>
          <Input
            className="mt-1.5"
            name="username"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label className="mt-4 block text-[13px] font-medium text-muted">
          <span>密码</span>
          <Input
            className="mt-1.5"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <Button
          variant="primary"
          className="mt-6 h-10 w-full text-sm"
          type="submit"
          disabled={submitting}
        >
          {submitting ? <Loader2 className="animate-spin" size={16} /> : null}
          {submitting ? '登录中…' : '登录'}
        </Button>
        <div className="mt-3 min-h-5 text-[13px] text-danger" role="alert">
          {error}
        </div>
      </form>
    </div>
  )
}

export default function AdminApp() {
  const [view, setView] = useState<View>('loading')
  const [data, setData] = useState<StatsData | null>(null)
  const [loginMessage, setLoginMessage] = useState('')
  const [dashError, setDashError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const showLogin = useCallback((message = '') => {
    setView('login')
    setData(null)
    setLoginMessage(message)
  }, [])

  const loadStats = useCallback(async () => {
    setDashError('')
    try {
      const res = await fetch('/api/admin/stats', { credentials: 'same-origin', cache: 'no-store' })
      let payload: any = null
      try {
        payload = await res.json()
      } catch {
        // 非 JSON 响应
      }
      if (res.status === 401) {
        showLogin()
        return
      }
      if (res.status === 503) {
        showLogin(payload?.error || '后台未配置')
        return
      }
      if (!res.ok || !payload?.ok) {
        setDashError(payload?.error || `加载失败（${res.status}）`)
        return
      }
      setData(payload as StatsData)
      setView('dash')
    } catch {
      setDashError('网络异常，请重试')
      if (view !== 'dash') showLogin('网络异常，请重试')
    }
  }, [showLogin, view])

  useEffect(() => {
    loadStats()
    // 只在首次挂载时检查登录状态
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = async (username: string, password: string) => {
    setSubmitting(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      let payload: any = null
      try {
        payload = await res.json()
      } catch {
        // 非 JSON 响应
      }
      if (!res.ok || !payload?.ok) {
        setLoginMessage(payload?.error || `登录失败（${res.status}）`)
        return
      }
      setLoginMessage('')
      setView('loading')
      await loadStats()
    } catch {
      setLoginMessage('网络异常，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  const refresh = async () => {
    setRefreshing(true)
    try {
      await loadStats()
    } finally {
      setRefreshing(false)
    }
  }

  const logout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' })
    } catch {
      // 忽略网络错误
    }
    showLogin('已退出登录')
  }

  if (view === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-muted">
        <Loader2 className="animate-spin" size={20} />
      </div>
    )
  }

  if (view === 'login') {
    return <LoginView message={loginMessage} onLogin={login} submitting={submitting} />
  }

  if (!data) return null

  return (
    <div className="min-h-screen bg-bg pb-16">
      <header className="sticky top-0 z-30 border-b border-border bg-[rgba(250,251,252,0.92)] backdrop-blur-[12px]">
        <div className="mx-auto flex w-[min(1320px,calc(100%_-_40px))] flex-wrap items-center justify-between gap-3 py-3.5">
          <div className="flex items-baseline gap-2">
            <strong className="text-[17px] font-bold tracking-[-0.01em] text-ink">统计后台</strong>
            <span className="text-[13px] text-faint">发票匣子</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-xs text-faint tabular-nums" title={new Date(data.generatedAt).toLocaleString('zh-CN', { hour12: false })}>
              更新于 {new Date(data.generatedAt).toLocaleTimeString('zh-CN', { hour12: false })}
            </span>
            <Button variant="outline" onClick={refresh} disabled={refreshing}>
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : undefined} />
              {refreshing ? '刷新中…' : '刷新数据'}
            </Button>
            <Button variant="ghost" onClick={logout}>
              <LogOut size={14} />
              退出登录
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-[min(1320px,calc(100%_-_40px))] gap-5 pt-6">
        {dashError ? (
          <div className="rounded-md border border-danger-soft bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
            {dashError}
          </div>
        ) : null}

        <KpiCards data={data} />
        <ActivityPanel daily={data.daily || []} />
        <ToolsPanel siteTools={data.siteTools} daily={data.daily || []} />

        <div className="grid grid-cols-2 gap-5 max-[1000px]:grid-cols-1">
          <DownloadsPanel downloads={data.downloads} />
          <VersionsPanel versions={data.versions || []} />
        </div>

        <DownloadDetailsPanel details={data.downloadDetails} />
        <DeviceDetailsPanel rows={data.deviceDetails || []} />
        <ToolDetailsPanel rows={data.toolDetails?.recent || []} />

        <Panel bodyClassName="px-6 py-5">
          <p className="grid gap-1.5 text-xs leading-[1.75] text-faint">
            <span>活跃设备：桌面端每 6 小时一次心跳，按随机安装标识按天去重，NAT 与动态 IP 不影响设备数。</span>
            <span>官网直链：同一天同一 IP 与浏览器只计一次。应用内更新：同一天同一设备同一版本只计一次，用于把自动更新从手动下载里剔除。</span>
            <span>网站工具：在线合并预览成功或 XML 解析成功后记一次，同一浏览器会话只记一次；不记录文件、票面内容或账号。</span>
            <span>下载明细：记录系统、设备类型、浏览器、粗略地区、来源页、IP 网段与完整 IP；完整 IP 仅管理员可见，保留 30 天后由定时任务清除，其余明细保留 1 年。</span>
            <span>设备明细：每台设备一行，汇总自心跳记录；IP 与地区为最近一次上报，完整 IP 同样 30 天后清除；留存按本周与上周是否活跃判断。</span>
            <span>工具使用明细：按事件时间列出最近记录，标识为当日 IP 与浏览器哈希前 12 位，不保存原始地址。</span>
            <span>GitHub Releases 的累计数与增量来自定时快照，仅在统计上线后才有增量。所有明细均不含发票、账号或机器信息。</span>
          </p>
        </Panel>
      </main>
    </div>
  )
}