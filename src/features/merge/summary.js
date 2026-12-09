import { A4 } from './constants.js'
import { items } from './state.js'

export function summaryRows() {
    const rows = []
    for (const item of items) {
      const invoices = item.invoices?.length ? item.invoices : [{}]
      for (const invoice of invoices) rows.push(invoice)
    }
    return rows
  }

export const money = (value) => Number(String(value ?? '').replace(/,/g, ''))

export function formatMoney(value) {
    const number = money(value)
    return Number.isFinite(number)
      ? number.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '—'
  }

export function formatDate(value) {
    const match = String(value || '').match(/(20\d{2})年(\d{1,2})月(\d{1,2})日/) ||
      String(value || '').match(/(20\d{2})-(\d{1,2})-(\d{1,2})/)
    return match ? `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}` : '—'
  }

export function fitText(ctx, text, maxWidth) {
    let value = String(text || '')
    if (ctx.measureText(value).width <= maxWidth) return value
    while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1)
    return `${value}…`
  }

export function wrapLines(ctx, text, maxWidth, maxLines) {
    const value = String(text || '')
    if (!value) return ['—']
    const lines = []
    let rest = value
    while (rest && lines.length < maxLines) {
      if (lines.length === maxLines - 1) {
        lines.push(fitText(ctx, rest, maxWidth))
        break
      }
      let fit = rest
      while (fit.length > 1 && ctx.measureText(fit).width > maxWidth) fit = fit.slice(0, -1)
      lines.push(fit)
      rest = rest.slice(fit.length)
    }
    return lines
  }

export function drawParagraph(ctx, lines, x, mid, lineHeight) {
    const start = mid - ((lines.length - 1) * lineHeight) / 2
    lines.forEach((line, index) => ctx.fillText(line, x, start + index * lineHeight))
  }

export async function summaryBytes(per) {
    const rows = summaryRows()
    const landscape = per === 1 || per === 4
    const width = landscape ? A4[1] : A4[0]
    const height = landscape ? A4[0] : A4[1]
    const scale = 2
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    const total = rows.reduce((sum, row) => {
      const value = money(row.amount)
      return Number.isFinite(value) ? sum + value : sum
    }, 0)

    const font = (size, weight = 400) => `${weight} ${size}px "Noto Sans SC", "Microsoft YaHei", sans-serif`
    const marginX = 32
    const innerW = width - marginX * 2
    const title = (document.getElementById('summaryTitle').value || '').trim() || '发票汇总清单'

    // 居中大标题，独占一行
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    let titleSize = 20
    ctx.font = font(titleSize, 700)
    while (titleSize > 12 && ctx.measureText(title).width > innerW) {
      titleSize -= 1
      ctx.font = font(titleSize, 700)
    }
    ctx.fillStyle = '#111827'
    ctx.fillText(fitText(ctx, title, innerW), width / 2, 58)
    ctx.textAlign = 'left'

    const top = 94
    const headerH = 34
    const footerH = 40
    const bodyBottom = height - 36
    const available = bodyBottom - top - headerH - footerH
    const maxRows = Math.max(1, Math.floor(available / 16))
    const shown = rows.slice(0, maxRows)
    const rowH = shown.length ? Math.max(16, Math.min(34, available / shown.length)) : 24
    const fontSize = Math.max(8, Math.min(11, rowH * 0.42))

    const weights = [0.06, 0.3, 0.3, 0.17, 0.17]
    const cols = []
    let x = marginX
    for (const weight of weights) {
      cols.push({ x, w: innerW * weight })
      x += innerW * weight
    }

    ctx.fillStyle = '#f5f6f8'
    ctx.fillRect(marginX, top, innerW, headerH)
    ctx.fillStyle = '#111827'
    ctx.font = font(10, 600)
    const headers = ['序号', '购买货物名称', '购买方', '金额', '开票日期']
    headers.forEach((label, index) => {
      const col = cols[index]
      if (index === 0 || index === 4) {
        ctx.textAlign = 'center'
        ctx.fillText(label, col.x + col.w / 2, top + headerH / 2)
      } else {
        ctx.textAlign = 'left'
        ctx.fillText(label, col.x + 8, top + headerH / 2)
      }
    })
    ctx.textAlign = 'left'

    let y = top + headerH
    shown.forEach((row, index) => {
      ctx.fillStyle = '#111827'
      const mid = y + rowH / 2
      ctx.textAlign = 'center'
      ctx.font = font(fontSize)
      ctx.fillText(String(index + 1).padStart(2, '0'), cols[0].x + cols[0].w / 2, mid)
      ctx.textAlign = 'left'
      const nameLines = rowH >= 26 ? 2 : 1
      const lineHeight = Math.max(9, fontSize * 1.2)
      drawParagraph(ctx, wrapLines(ctx, row.goods, cols[1].w - 16, nameLines), cols[1].x + 8, mid, lineHeight)
      drawParagraph(ctx, wrapLines(ctx, row.buyer, cols[2].w - 16, nameLines), cols[2].x + 8, mid, lineHeight)
      ctx.fillText(row.amount ? `￥ ${formatMoney(row.amount)}` : '—', cols[3].x + 8, mid)
      ctx.textAlign = 'center'
      ctx.fillText(formatDate(row.date), cols[4].x + cols[4].w / 2, mid)
      ctx.strokeStyle = '#e5e7eb'
      ctx.lineWidth = 0.6
      ctx.beginPath()
      ctx.moveTo(marginX, y + rowH)
      ctx.lineTo(marginX + innerW, y + rowH)
      ctx.stroke()
      y += rowH
    })

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(marginX, y, innerW, footerH)
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(marginX, y)
    ctx.lineTo(marginX + innerW, y)
    ctx.stroke()

    ctx.fillStyle = '#6b7280'
    ctx.font = font(9.5)
    ctx.textAlign = 'left'
    const note = shown.length < rows.length
      ? `共 ${rows.length} 张，另有 ${rows.length - shown.length} 张未列出`
      : `共 ${rows.length} 张`
    ctx.fillText(note, cols[0].x + 8, y + footerH / 2)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#111827'
    ctx.font = font(13, 700)
    ctx.fillText(`合计金额  ￥ ${formatMoney(total)}`, cols[4].x + cols[4].w - 8, y + footerH / 2)
    ctx.textAlign = 'left'

    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 0.8
    ctx.strokeRect(marginX, top, innerW, y + footerH - top)

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('汇总清单生成失败')
    return new Uint8Array(await blob.arrayBuffer())
  }
