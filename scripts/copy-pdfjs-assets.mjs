#!/usr/bin/env node
/**
 * 把 pdf.js 的 CMap 和标准字体复制到 public/pdfjs，供在线合并预览渲染中文 PDF。
 * 这些文件体积约 3.3 MB，只在 /merge/ 用到，不参与首屏加载；目录已 gitignore，构建前自动生成。
 */
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const src = path.join(root, 'node_modules', 'pdfjs-dist')
const out = path.join(root, 'public', 'pdfjs')

if (!fs.existsSync(src)) {
  console.error('[pdfjs] 找不到 pdfjs-dist，先 npm install')
  process.exit(0)
}

for (const dir of ['cmaps', 'standard_fonts', 'wasm']) {
  const from = path.join(src, dir)
  const to = path.join(out, dir)
  if (!fs.existsSync(from)) continue
  fs.mkdirSync(to, { recursive: true })
  let copied = 0
  for (const file of fs.readdirSync(from)) {
    const target = path.join(to, file)
    const source = path.join(from, file)
    if (fs.existsSync(target) && fs.statSync(target).size === fs.statSync(source).size) continue
    fs.copyFileSync(source, target)
    copied += 1
  }
  console.log(`[pdfjs] ${dir}: ${copied} 个文件已更新`)
}

for (const file of ['openjpeg.wasm', 'jbig2.wasm']) {
  if (!fs.existsSync(path.join(out, 'wasm', file))) {
    console.error(`[pdfjs] 缺少 wasm/${file}；图片型 PDF 预览会失败`)
    process.exit(1)
  }
}
