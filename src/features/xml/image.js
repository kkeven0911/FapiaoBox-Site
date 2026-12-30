/** 把当前发票的数据票面导出为 PNG：先复用 PDF 排版，再由 pdf.js 渲染成位图 */

import { createInvoicePdf } from './pdf.js'
import { getPdfjs } from '../merge/engines.js'

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('浏览器未能生成图片。'))
    }, 'image/png')
  })
}

export async function createInvoiceImage(invoices, options = {}) {
  const pdf = await createInvoicePdf(invoices, options)
  const pdfjs = await getPdfjs()
  const task = pdfjs.getDocument({
    data: new Uint8Array(await pdf.blob.arrayBuffer()),
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    wasmUrl: '/pdfjs/wasm/',
  })
  const doc = await task.promise
  const scale = options.scale || 2
  const pages = []

  try {
    for (let index = 1; index <= doc.numPages; index += 1) {
      const page = await doc.getPage(index)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      await page.render({
        canvasContext: canvas.getContext('2d'),
        viewport,
      }).promise
      pages.push(canvas)
      page.cleanup()
    }
  } finally {
    await task.destroy().catch(() => {})
  }

  if (!pages.length) throw new Error('没有可导出的页面。')

  const width = Math.max(...pages.map((canvas) => canvas.width))
  const height = pages.reduce((sum, canvas) => sum + canvas.height, 0)
  const output = document.createElement('canvas')
  output.width = width
  output.height = height
  const context = output.getContext('2d')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  let top = 0
  for (const canvas of pages) {
    context.drawImage(canvas, 0, top)
    top += canvas.height
  }

  const trimmed = trimWhiteBorder(output, 24)

  return {
    blob: await canvasToBlob(trimmed),
    warnings: pdf.warnings,
    pages: pages.length,
    width: trimmed.width,
    height: trimmed.height,
  }
}

/** 去掉图片四周的白边；A4 页面下半部通常是空白 */
function trimWhiteBorder(canvas, padding) {
  const context = canvas.getContext('2d')
  let pixels
  try {
    pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  } catch {
    return canvas
  }

  const { width, height, data } = pixels
  let left = width
  let top = height
  let right = -1
  let bottom = -1

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4
      if (data[index] < 250 || data[index + 1] < 250 || data[index + 2] < 250) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }

  if (right < left || bottom < top) return canvas

  const x = Math.max(0, left - padding)
  const y = Math.max(0, top - padding)
  const width2 = Math.min(width - x, right - left + 1 + padding * 2)
  const height2 = Math.min(height - y, bottom - top + 1 + padding * 2)
  if (width2 === width && height2 === height && x === 0 && y === 0) return canvas

  const out = document.createElement('canvas')
  out.width = width2
  out.height = height2
  const outContext = out.getContext('2d')
  outContext.fillStyle = '#ffffff'
  outContext.fillRect(0, 0, width2, height2)
  outContext.drawImage(canvas, x, y, width2, height2, 0, 0, width2, height2)
  return out
}