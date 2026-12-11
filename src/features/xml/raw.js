/** 原件视图：只读格式化 + 复制 + 下载原始字节 */

import { attachCopy } from './clipboard.js'
import { downloadBlob, safeFileName } from './download.js'

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

export function formatXml(xml) {
  const text = String(xml || '').replace(/\r\n?/g, '\n').trim()
  if (!text) return ''

  const lines = text.replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n')
  let indent = 0
  const out = []

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (/^<\//.test(line)) indent = Math.max(0, indent - 1)
    out.push(`${'  '.repeat(indent)}${line}`)
    if (/^<[^!?/][^>]*[^/]>$/.test(line) && !/<\/[^>]+>$/.test(line)) indent += 1
  }

  return out.join('\n')
}

export function renderRaw(entry) {
  const wrap = el('div', 'raw-view')

  const bar = el('div', 'raw-bar')
  const note = el('span', 'raw-note', '只读')
  const actions = el('div', 'raw-actions')

  const copy = el('button', 'copy-btn')
  copy.type = 'button'
  copy.setAttribute('aria-label', '复制原始 XML')
  attachCopy(copy, () => entry.text)

  const download = el('button', 'ghost-btn', '下载原件')
  download.type = 'button'
  download.setAttribute('aria-label', '下载原始 XML 文件')
  download.addEventListener('click', () => {
    const blob = new Blob([entry.bytes], { type: 'application/xml' })
    downloadBlob(blob, safeFileName(entry.fileName, 'invoice.xml'))
  })

  actions.append(copy, download)
  bar.append(note, actions)

  const pre = el('pre', 'raw-text')
  pre.textContent = formatXml(entry.text)

  wrap.append(bar, pre)
  return wrap
}