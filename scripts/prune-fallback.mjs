#!/usr/bin/env node
/**
 * 构建后清理 Starlight 为未翻译页面生成的英文回退页，并重建 Pagefind 索引。
 * 只删由 fallback-routes.mjs 计算出的路由，不碰英文已有文档和站内自定义页面。
 */
import fs from 'node:fs'
import path from 'node:path'
import { createIndex, close } from 'pagefind'
import { findAssetDir, getStarlightFallbackPaths } from './fallback-routes.mjs'

const assetDir = findAssetDir()
if (!assetDir) {
  console.error('[prune-fallback] 找不到构建产物目录（.cloudflare/output 下没有 sitemap-index.xml）')
  process.exit(1)
}

const routes = getStarlightFallbackPaths()
let removed = 0
for (const route of routes) {
  const target = path.join(assetDir, route.replace(/^\//, '').replace(/\/$/, ''))
  if (fs.existsSync(target)) {
    fs.rmSync(target, { recursive: true, force: true })
    removed++
  }
}

const pagefindDir = path.join(assetDir, 'pagefind')
if (fs.existsSync(pagefindDir)) {
  fs.rmSync(pagefindDir, { recursive: true, force: true })
  const { index, errors } = await createIndex({})
  if (errors.length) {
    console.error('[prune-fallback] Pagefind 建索引失败：', errors.join('; '))
    process.exit(1)
  }
  await index.addDirectory({ path: assetDir })
  await index.writeFiles({ outputPath: pagefindDir })
  await close()
}

console.log(`[prune-fallback] 已移除 ${removed}/${routes.length} 个回退页，并重建 Pagefind 索引`)