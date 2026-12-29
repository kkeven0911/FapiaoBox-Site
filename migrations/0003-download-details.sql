-- 下载明细（完整 IP 短保留 30 天，由 stats-cron 到期清除 ip 字段，其余粗粒度明细保留 1 年）。
ALTER TABLE download_events ADD COLUMN ip TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN os TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN device TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN browser TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN country TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN region TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN city TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN referer TEXT NOT NULL DEFAULT '';
ALTER TABLE download_events ADD COLUMN ip_prefix TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_download_events_created ON download_events(created_at);