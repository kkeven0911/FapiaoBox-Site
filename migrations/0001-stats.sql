-- 官网统计后台用到的 D1 表。使用前执行：
--   wrangler d1 execute fapiaobox-stats --remote --file=migrations/0001-stats.sql

-- 活跃设备心跳：桌面端每次上报合并成「某天某设备」一行，保留明细供留存分析
CREATE TABLE IF NOT EXISTS update_pings (
  day TEXT NOT NULL,
  install_id TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '',
  pings INTEGER NOT NULL DEFAULT 1,
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  PRIMARY KEY (day, install_id)
);
CREATE INDEX IF NOT EXISTS idx_update_pings_day ON update_pings(day);
CREATE INDEX IF NOT EXISTS idx_update_pings_install ON update_pings(install_id);

-- 下载事件：官网直链（web-direct）与桌面端自动更新（update-gitcode / update-github）
-- 同一天、同渠道、同一设备（或同一 IP+UA）只记一次，避免刷新刷量
CREATE TABLE IF NOT EXISTS download_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  channel TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '',
  dedup_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (day, channel, dedup_hash)
);
CREATE INDEX IF NOT EXISTS idx_download_events_day ON download_events(day);
CREATE INDEX IF NOT EXISTS idx_download_events_channel ON download_events(channel);

-- GitHub Releases 安装包 download_count 快照（由 stats-cron 定时写入）
CREATE TABLE IF NOT EXISTS release_snapshots (
  repo TEXT NOT NULL,
  tag TEXT NOT NULL,
  asset TEXT NOT NULL,
  downloads INTEGER NOT NULL,
  taken_at INTEGER NOT NULL,
  PRIMARY KEY (repo, tag, asset, taken_at)
);
CREATE INDEX IF NOT EXISTS idx_release_snapshots_asset ON release_snapshots(repo, tag, asset);

-- 后台登录尝试：仅用于按 IP 限制爆破频率
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash TEXT NOT NULL,
  ok INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_hash, at);