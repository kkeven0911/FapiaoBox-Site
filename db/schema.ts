// Drizzle 映射：与 migrations/0001-stats.sql、0002-site-tools.sql 的 D1 表结构一致。
import { sqliteTable, text, integer, primaryKey, uniqueIndex, index } from 'drizzle-orm/sqlite-core'

export const updatePings = sqliteTable(
  'update_pings',
  {
    day: text('day').notNull(),
    installId: text('install_id').notNull(),
    version: text('version').notNull().default(''),
    pings: integer('pings').notNull().default(1),
    firstSeenAt: integer('first_seen_at').notNull(),
    lastSeenAt: integer('last_seen_at').notNull(),
    // 心跳设备明细（migrations/0004-update-ping-details.sql）
    os: text('os').notNull().default(''),
    ip: text('ip').notNull().default(''),
    country: text('country').notNull().default(''),
    region: text('region').notNull().default(''),
    city: text('city').notNull().default(''),
  },
  (t) => [
    primaryKey({ columns: [t.day, t.installId] }),
    index('idx_update_pings_day').on(t.day),
    index('idx_update_pings_install').on(t.installId),
    index('idx_update_pings_last').on(t.lastSeenAt),
  ],
)

export const downloadEvents = sqliteTable(
  'download_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    day: text('day').notNull(),
    channel: text('channel').notNull(),
    version: text('version').notNull().default(''),
    dedupHash: text('dedup_hash').notNull(),
    createdAt: integer('created_at').notNull(),
    // 下载明细（migrations/0003-download-details.sql）
    ip: text('ip').notNull().default(''),
    os: text('os').notNull().default(''),
    device: text('device').notNull().default(''),
    browser: text('browser').notNull().default(''),
    country: text('country').notNull().default(''),
    region: text('region').notNull().default(''),
    city: text('city').notNull().default(''),
    referer: text('referer').notNull().default(''),
    ipPrefix: text('ip_prefix').notNull().default(''),
  },
  (t) => [
    uniqueIndex('download_events_day_channel_hash').on(t.day, t.channel, t.dedupHash),
    index('idx_download_events_day').on(t.day),
    index('idx_download_events_channel').on(t.channel),
    index('idx_download_events_created').on(t.createdAt),
  ],
)

export const releaseSnapshots = sqliteTable(
  'release_snapshots',
  {
    repo: text('repo').notNull(),
    tag: text('tag').notNull(),
    asset: text('asset').notNull(),
    downloads: integer('downloads').notNull(),
    takenAt: integer('taken_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.repo, t.tag, t.asset, t.takenAt] }),
    index('idx_release_snapshots_asset').on(t.repo, t.tag, t.asset),
  ],
)

export const loginAttempts = sqliteTable(
  'login_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ipHash: text('ip_hash').notNull(),
    ok: integer('ok').notNull().default(0),
    at: integer('at').notNull(),
  },
  (t) => [index('idx_login_attempts_ip').on(t.ipHash, t.at)],
)

export const merges = sqliteTable('merges', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  createdAt: integer('created_at').notNull(),
  ipHash: text('ip_hash').notNull(),
})

export const xmlUses = sqliteTable(
  'xml_uses',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    createdAt: integer('created_at').notNull(),
    ipHash: text('ip_hash').notNull(),
  },
  (t) => [
    index('idx_xml_uses_created').on(t.createdAt),
    index('idx_xml_uses_ip').on(t.ipHash, t.createdAt),
  ],
)