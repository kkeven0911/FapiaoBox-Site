import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsRoot = path.join(siteRoot, 'src', 'content', 'docs')

function listMarkdown(dir, base = '') {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name
    if (entry.isDirectory()) out.push(...listMarkdown(path.join(dir, entry.name), rel))
    else if (entry.name.endsWith('.md')) out.push(rel)
  }
  return out
}

/**
 * Starlight 多语言站点会为默认语言里「没有译文」的页面自动生成 `/en/...` 回退页。
 * 官网的英文指南只有 7 篇，其余中文页面在英文站应保持不存在，这里算出要排除的回退路由。
 */
export function getStarlightFallbackPaths() {
  const enFiles = new Set(
    listMarkdown(path.join(docsRoot, 'en'))
      .map((rel) => rel.replace(/\.md$/, '')),
  )
  const fallback = []
  for (const rel of listMarkdown(docsRoot)) {
    if (rel.startsWith('en/')) continue
    const slugRel = rel.replace(/\.md$/, '')
    if (enFiles.has(slugRel)) continue
    const slug = slugRel.replace(/\/index$/, '').replace(/^index$/, '')
    fallback.push(slug ? `/en/${slug}/` : '/en/')
  }
  return fallback.sort()
}

export function findAssetDir() {
  const outDir = path.join(siteRoot, '.cloudflare', 'output')
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const full = path.join(dir, entry.name)
      if (fs.existsSync(path.join(full, 'sitemap-index.xml'))) return full
      const found = walk(full)
      if (found) return found
    }
    return null
  }
  return fs.existsSync(outDir) ? walk(outDir) : null
}