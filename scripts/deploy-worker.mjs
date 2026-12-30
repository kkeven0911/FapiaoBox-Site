#!/usr/bin/env node
/**
 * 当 cf CLI 没有 Workers 权限时，用已登录的 wrangler 部署同一份构建产物。
 * 从 .cloudflare/output 的 worker.config.json 生成临时 wrangler 配置，
 * 绑定、路由、D1、R2 都沿用构建结果；已有 secrets 不会被 wrangler 删除。
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const root = path.resolve(import.meta.dirname, '..')
const workerRoot = path.join(root, '.cloudflare', 'output', 'v1', 'workers', 'default')
const sourceConfig = path.join(workerRoot, 'worker.config.json')
const mainCandidates = [
  path.join(workerRoot, 'bundle', 'entry.mjs'),
  path.join(workerRoot, 'entry.mjs'),
]
const main = mainCandidates.find((file) => fs.existsSync(file))
const assets = path.join(workerRoot, 'assets')
const configPath = path.join(root, '.tmp', 'wrangler.deploy.json')

if (!fs.existsSync(sourceConfig)) {
  console.error('[deploy-worker] 缺少构建产物，先运行 npm run build')
  process.exit(1)
}
if (!main) {
  console.error('[deploy-worker] 找不到 Worker 入口；先运行 npm run build')
  process.exit(1)
}

const generated = JSON.parse(fs.readFileSync(sourceConfig, 'utf8'))
const env = generated.env || {}
const d1 = env.DB
const r2 = env.PROMO
const routes = (generated.triggers || [])
  .filter((trigger) => trigger.type === 'fetch')
  .map((trigger) => ({ pattern: trigger.pattern, zone_name: trigger.zone }))

const config = {
  name: generated.name || 'fapiaobox-site',
  main,
  compatibility_date: generated.compatibilityDate || '2026-12-01',
  assets: {
    directory: assets,
    binding: env.ASSETS ? 'ASSETS' : undefined,
  },
  routes,
  ...(d1?.type === 'd1'
    ? { d1_databases: [{ binding: 'DB', database_name: d1.name, database_id: d1.id }] }
    : {}),
  ...(r2?.type === 'r2'
    ? { r2_buckets: [{ binding: 'PROMO', bucket_name: r2.name }] }
    : {}),
}

fs.mkdirSync(path.dirname(configPath), { recursive: true })
fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8')

const wrangler = path.join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js')
if (!fs.existsSync(wrangler)) {
  console.error('[deploy-worker] 找不到 wrangler，先 npm install')
  process.exit(1)
}

const args = [wrangler, 'deploy', '--config', configPath]
if (process.argv.includes('--dry-run')) args.push('--dry-run')

console.log(`[deploy-worker] wrangler ${args.slice(2).join(' ')}`)
const result = spawnSync(process.execPath, args, { stdio: 'inherit', cwd: root })
process.exit(result.status ?? 1)