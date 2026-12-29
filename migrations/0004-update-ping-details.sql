-- 设备心跳明细（用于活跃设备 / 安装设备 / 留存率下钻）。
-- 完整 IP 与下载明细同一口径：仅运营者后台可见，保留 30 天后由 stats-cron 清除；其余保留 1 年。
ALTER TABLE update_pings ADD COLUMN os TEXT NOT NULL DEFAULT '';
ALTER TABLE update_pings ADD COLUMN ip TEXT NOT NULL DEFAULT '';
ALTER TABLE update_pings ADD COLUMN country TEXT NOT NULL DEFAULT '';
ALTER TABLE update_pings ADD COLUMN region TEXT NOT NULL DEFAULT '';
ALTER TABLE update_pings ADD COLUMN city TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_update_pings_last ON update_pings(last_seen_at);