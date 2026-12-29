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
const contentRoot = path.join(siteRoot, 'src', 'content')

const files = [
  {
    from: '操作手册.md',
    to: 'docs/guide.md',
    title: '使用指南',
    description: '从收票、核对、归集到合并打印的完整操作说明。',
  },
  {
    from: '更新日志.md',
    to: 'pages/zh-cn/changelog.md',
    title: '更新日志',
    description: '发票匣子 1.0.0 以来各版本的主要变化。',
  },
  {
    from: '隐私说明.md',
    to: 'docs/privacy.md',
    title: '隐私说明',
    description: '发票匣子如何处理发票、邮箱与本地数据。',
  },
  {
    from: '用户协议.md',
    to: 'docs/terms.md',
    title: '用户协议',
    description: '发票匣子的许可、使用限制与责任说明。',
  },
  {
    from: '开源许可.md',
    to: 'docs/licenses.md',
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

/**
 * 官网更新日志按天合并：源文件仍是「一个版本一节」，站点输出「一天一节」，
 * 每个版本保留自己的时间，避免同一天多次发版把日期标题刷成一片。
 * 源文件不改成按天结构，发版工具仍能按 `## V<version>` 定位和插入。
 */
function groupChangelog(markdown) {
  const headingRe =
    /^##\s+V([^\s—]+)\s*—\s*(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?\s*$/
  const preamble = []
  const sections = []
  let current = null

  for (const line of markdown.split(/\r?\n/)) {
    const m = headingRe.exec(line)
    if (m) {
      if (current) sections.push(current)
      current = {
        version: m[1],
        y: Number(m[2]),
        mo: Number(m[3]),
        d: Number(m[4]),
        time: m[5] || '',
        body: [],
      }
    } else if (current) {
      current.body.push(line)
    } else {
      preamble.push(line)
    }
  }
  if (current) sections.push(current)

  const groups = new Map()
  for (const s of sections) {
    const key = `${s.y}-${s.mo}-${s.d}`
    if (!groups.has(key)) groups.set(key, { y: s.y, mo: s.mo, d: s.d, items: [] })
    groups.get(key).items.push(s)
  }

  const days = [...groups.values()].sort((a, b) => b.y - a.y || b.mo - a.mo || b.d - a.d)
  const out = []
  const lead = preamble.join('\n').trim()
  if (lead) out.push(lead, '')

  for (const day of days) {
    out.push(`## ${day.y} 年 ${day.mo} 月 ${day.d} 日`, '')
    day.items.sort((a, b) => (b.time || '').localeCompare(a.time || ''))
    for (const s of day.items) {
      const time = s.time || '时间未记录'
      out.push(`### **V${s.version}** ${time}`, '')
      const body = s.body.join('\n').trim()
      if (body) out.push(body, '')
    }
  }

  return out.join('\n').trim()
}

if (!fs.existsSync(docsRoot)) {
  console.error(`[sync-content] 找不到文档目录：${docsRoot}`)
  console.error('[sync-content] 这个脚本只在本仓库（../app 存在）里运行。')
  process.exit(1)
}

for (const file of files) {
  const source = path.join(docsRoot, file.from)
  if (!fs.existsSync(source)) {
    console.error(`[sync-content] 缺少源文件：${source}`)
    process.exit(1)
  }

  const raw = fs.readFileSync(source, 'utf8')
  const body = stripFirstH1(raw)
  const baseName = path.basename(file.to)
  let cleaned = baseName === 'guide.md' ? stripManualToc(body) : body
  if (baseName === 'changelog.md') cleaned = groupChangelog(cleaned)
  const updatedAt = (() => {
    const d = fs.statSync(source).mtime
    const pad = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  })()

  const frontmatter = [
    '---',
    `title: ${yamlString(file.title)}`,
    `description: ${yamlString(file.description)}`,
    `updatedAt: ${yamlString(updatedAt)}`,
    '---',
    '',
  ].join('\n')

  const dest = path.join(contentRoot, file.to)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, frontmatter + cleaned + '\n', 'utf8')
  console.log(`[sync-content] ${file.from} -> src/content/${file.to}`)
}

console.log('[sync-content] 完成')
