#!/usr/bin/env node
/**
 * 把 app/docs 的公开文档同步到站点内容目录。
 * 只在本地维护时运行；生成结果要提交到仓库，GitCode / Cloudflare 构建不依赖 ../app。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const siteRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(siteRoot, '..')
const docsRoot = path.join(repoRoot, 'app', 'docs')
const outRoot = path.join(siteRoot, 'src', 'content', 'docs', 'zh-cn')

const files = [
  {
    from: '操作手册.md',
    to: 'guide.md',
    title: '使用指南',
    description: '从收票、核对、归集到合并打印的完整操作说明。',
  },
  {
    from: '更新日志.md',
    to: 'changelog.md',
    title: '更新日志',
    description: '发票匣子 1.0.0 以来各版本的主要变化。',
  },
  {
    from: '隐私说明.md',
    to: 'privacy.md',
    title: '隐私说明',
    description: '发票匣子如何处理发票、邮箱与本地数据。',
  },
  {
    from: '用户协议.md',
    to: 'terms.md',
    title: '用户协议',
    description: '发票匣子的许可、使用限制与责任说明。',
  },
  {
    from: '开源许可.md',
    to: 'licenses.md',
    title: '第三方开源许可',
    description: '随发票匣子分发的第三方组件与标准许可证文本。',
  },
]

function stripFirstH1(markdown) {
  const lines = markdown.split(/\r?\n/)
  const index = lines.findIndex((line) => /^#\s+/.test(line))
  if (index === -1) return markdown.trim()
  lines.splice(index, 1)
  return lines.join('\n').trim()
}

/** 手册开头自带一份目录；站点用右侧 sticky 目录，去掉这份避免重复。 */
function stripManualToc(markdown) {
  const lines = markdown.split(/\r?\n/)
  const start = lines.findIndex((line) => /^- \[.+\]\(#.+\)$/.test(line.trim()))
  if (start === -1) return markdown

  let end = start
  while (end < lines.length && /^- \[.+\]\(#.+\)$/.test(lines[end].trim())) {
    end += 1
  }
  lines.splice(start, end - start)
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

function yamlString(value) {
  return JSON.stringify(value)
}

if (!fs.existsSync(docsRoot)) {
  console.error(`[sync-content] 找不到文档目录：${docsRoot}`)
  console.error('[sync-content] 这个脚本只在本仓库（../app 存在）里运行。')
  process.exit(1)
}

fs.mkdirSync(outRoot, { recursive: true })

for (const file of files) {
  const source = path.join(docsRoot, file.from)
  if (!fs.existsSync(source)) {
    console.error(`[sync-content] 缺少源文件：${source}`)
    process.exit(1)
  }

  const raw = fs.readFileSync(source, 'utf8')
  const body = stripFirstH1(raw)
  const cleaned = file.to === 'guide.md' ? stripManualToc(body) : body
  const updatedAt = fs.statSync(source).mtime.toISOString().slice(0, 10)

  const frontmatter = [
    '---',
    `title: ${yamlString(file.title)}`,
    `description: ${yamlString(file.description)}`,
    `updatedAt: ${yamlString(updatedAt)}`,
    '---',
    '',
  ].join('\n')

  fs.writeFileSync(path.join(outRoot, file.to), frontmatter + cleaned + '\n', 'utf8')
  console.log(`[sync-content] ${file.from} -> src/content/docs/zh-cn/${file.to}`)
}

console.log('[sync-content] 完成')
