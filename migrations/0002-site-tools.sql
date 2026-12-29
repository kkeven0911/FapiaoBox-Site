-- XML 发票阅读器匿名使用计数，表结构沿用 merges（created_at + ip_hash，哈希含日期与 UA）。
-- merges 在线上已由 /api/use 首次写入时自动存在；这里补 IF NOT EXISTS 方便全新库初始化。
CREATE TABLE IF NOT EXISTS merges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  ip_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS xml_uses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  ip_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_xml_uses_created ON xml_uses(created_at);
CREATE INDEX IF NOT EXISTS idx_xml_uses_ip ON xml_uses(ip_hash, created_at);