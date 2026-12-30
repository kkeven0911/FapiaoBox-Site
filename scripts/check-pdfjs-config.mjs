#!/usr/bin/env node
/**
 * pdf.js 的图片解码依赖 wasmUrl；新增 getDocument 入口时如果忘了配置，
 * 线上会出现“下载正常、预览空白”。构建前做一次静态检查。
 */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const featureRoot = path.join(root, 'src', 'features')
const files = []

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name)
    if (entry.isDirectory()) walk(target)
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(target)
  }
}

walk(featureRoot)

const failures = []
let checked = 0
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8')
  if (!source.includes('getDocument(')) continue
  checked += 1
  if (!source.includes('wasmUrl:')) {
    failures.push(path.relative(root, file))
  }
}

if (!checked) {
  console.error('[pdfjs-check] 没有找到 getDocument 调用，检查路径是否变化')
  process.exit(1)
}
if (failures.length) {
  console.error('[pdfjs-check] 以下文件调用 getDocument 但没有 wasmUrl：')
  for (const file of failures) console.error(`  - ${file}`)
  process.exit(1)
}
console.log(`[pdfjs-check] ${checked} 个 pdf.js 入口都配置了 wasmUrl`)