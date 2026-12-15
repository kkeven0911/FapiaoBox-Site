/** 数据票面 PDF：参考真实电子发票红色版式，PDFKit 浏览器版 */

import PDFDocument, { registerStdFonts } from 'pdfkit'
import Helvetica from 'pdfkit/standard-fonts/Helvetica'
import { PDF_PAGE, NOTO_FONT_URL } from './constants.js'
import { toCents } from './validate.js'

registerStdFonts(Helvetica)

const FONT = 'Noto'
const PAGE_W = PDF_PAGE.width
const PAGE_H = PDF_PAGE.height
const MARGIN = 30
const BOTTOM = PAGE_H - 58
const ITEMS_MIN_BOTTOM = 290

const INK = '#1d1d1f'
const TITLE = '#a8071a'
const LINE = '#b42318'
const LINE_SOFT = '#d9a3a0'
const WEAK = '#5b6673'

const ITEM_COLS = [
  ['项目名称', 0.38],
  ['规格型号', 0.12],
  ['单位', 0.06],
  ['数量', 0.07],
  ['单价', 0.11],
  ['金额', 0.1],
  ['税率/征收率', 0.08],
  ['税额', 0.08],
]

const ITEM_ALIGN = ['left', 'left', 'center', 'right', 'right', 'right', 'center', 'right']

const ASTRAL = /[\u{10000}-\u{10FFFF}]/gu
const NAME_LABEL_WIDTH = 34

let fontPromise = null

export function loadFont() {
  if (!fontPromise) {
    fontPromise = fetch(NOTO_FONT_URL)
      .then(async (response) => {
        if (!response.ok) throw new Error(`字体下载失败（${response.status}）`)
        return new Uint8Array(await response.arrayBuffer())
      })
      .catch((error) => {
        fontPromise = null
        throw error
      })
  }
  return fontPromise
}

function clean(value, warnings) {
  const text = value === null || value === undefined || value === '' ? '—' : String(value)
  const matches = text.match(ASTRAL)
  if (!matches) return text
  for (const char of matches) warnings.add(char)
  return text.replace(ASTRAL, '□')
}

function dash(value) {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

function num(value, digits = 6) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(String(value).replace(/[,，\s]/g, ''))
  if (!Number.isFinite(number)) return String(value)
  if (number === 0) return '0'
  return number.toFixed(digits).replace(/\.?0+$/, '')
}

function money(value) {
  const cents = toCents(value)
  return cents === null ? dash(value) : (cents / 100).toFixed(2)
}

function rate(value) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(value)
  if (!Number.isFinite(number)) return String(value)
  return `${Number((number * 100).toFixed(2))}%`
}

function faceTitle(invoice) {
  if (invoice.type.code === 'digital_general') return '电子发票<XML>'
  if (invoice.type.code === 'digital_special') return '电子发票（增值税专用发票）<XML>'
  return `${invoice.type.label}<XML>`
}

function setFont(doc, size) {
  doc.font(FONT).fontSize(size)
}

function line(doc, x1, y1, x2, y2, color = LINE, width = 0.6) {
  doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(width).strokeColor(color).stroke()
}

function rect(doc, x, y, width, height, { stroke = LINE, fill = null, lineWidth = 0.6 } = {}) {
  doc.lineWidth(lineWidth).strokeColor(stroke)
  if (fill) doc.fillColor(fill)
  doc.rect(x, y, width, height)
  if (fill) doc.fillAndStroke()
  else doc.stroke()
}

function addPage(doc) {
  doc.addPage({ size: [PAGE_W, PAGE_H], margin: 0 })
}

function drawVertical(doc, text, x, y, width, height, size) {
  const chars = [...text]
  const step = size * 1.2
  const total = chars.length * step
  let cursor = y + Math.max(4, (height - total) / 2)
  setFont(doc, size)
  doc.fillColor(TITLE)
  for (const char of chars) {
    doc.text(char, x, cursor, { width, align: 'center', lineBreak: false })
    cursor += step
  }
}

function drawHeader(doc, invoice, warnings, continuation = false) {
  const x0 = MARGIN
  const x1 = PAGE_W - MARGIN

  if (continuation) {
    setFont(doc, 11)
    doc.fillColor(TITLE).text(`${clean(faceTitle(invoice), warnings)} · 续页`, x0, 24, {
      width: x1 - x0,
      align: 'center',
      lineBreak: false,
    })
    setFont(doc, 8.4)
    doc.fillColor(INK).text(`发票号码：${clean(invoice.invoiceNo, warnings)}`, x1 - 280, 24, {
      width: 280,
      align: 'right',
      lineBreak: false,
    })
    return 52
  }

  setFont(doc, 21)
  doc.fillColor(TITLE).text(clean(faceTitle(invoice), warnings), x0, 19, {
    width: x1 - x0,
    align: 'center',
    lineBreak: false,
  })

  setFont(doc, 9)
  const invoiceNoLabel = '发票号码：'
  const invoiceNoValue = clean(invoice.invoiceNo, warnings)
  const dateLabel = '开票日期：'
  const dateValue = clean(invoice.date, warnings)
  const invoiceNoLabelWidth = doc.widthOfString(invoiceNoLabel)
  const dateLabelWidth = doc.widthOfString(dateLabel)
  const metaWidth = Math.max(
    invoiceNoLabelWidth + doc.widthOfString(invoiceNoValue),
    dateLabelWidth + doc.widthOfString(dateValue),
  ) + 4
  const metaX = x1 - metaWidth

  doc.fillColor(TITLE).text(invoiceNoLabel, metaX, 14, { lineBreak: false })
  doc.fillColor(INK).text(invoiceNoValue, metaX + invoiceNoLabelWidth, 14, { lineBreak: false })
  doc.fillColor(TITLE).text(dateLabel, metaX, 30, { lineBreak: false })
  doc.fillColor(INK).text(dateValue, metaX + dateLabelWidth, 30, { lineBreak: false })

  return 66
}

function partyNames(party) {
  return [
    ['名称：', party.name],
    ['统一社会信用代码/纳税人识别号：', party.taxNo],
  ]
}

function drawParty(doc, invoice, warnings, y) {
  const x0 = MARGIN
  const x1 = PAGE_W - MARGIN
  const half = (x1 - x0) / 2
  const labelWidth = 24
  const valueWidth = half - labelWidth - 12

  setFont(doc, 8.2)
  const taxLabelWidth = Math.ceil(doc.widthOfString('统一社会信用代码/纳税人识别号：')) + 4

  const buyer = partyNames(invoice.buyer)
  const seller = partyNames(invoice.seller)

  setFont(doc, 8.8)
  const nameHeight = Math.max(
    doc.heightOfString(clean(buyer[0][1] || '—', warnings), { width: valueWidth - NAME_LABEL_WIDTH }),
    doc.heightOfString(clean(seller[0][1] || '—', warnings), { width: valueWidth - NAME_LABEL_WIDTH }),
  ) + 8
  const taxHeight = Math.max(
    doc.heightOfString(clean(buyer[1][1] || '—', warnings), { width: valueWidth - taxLabelWidth }),
    doc.heightOfString(clean(seller[1][1] || '—', warnings), { width: valueWidth - taxLabelWidth }),
  ) + 8

  const height = Math.max(30, nameHeight) + Math.max(30, taxHeight)
  rect(doc, x0, y, x1 - x0, height, { fill: '#ffffff' })
  line(doc, x0 + labelWidth, y, x0 + labelWidth, y + height, LINE, 0.6)
  line(doc, x0 + half, y, x0 + half, y + height, LINE, 0.6)
  line(doc, x0 + half + labelWidth, y, x0 + half + labelWidth, y + height, LINE, 0.6)

  drawVertical(doc, '购买方信息', x0 + 2, y, labelWidth - 4, height, 7.8)
  drawVertical(doc, '销售方信息', x0 + half + 2, y, labelWidth - 4, height, 7.8)

  const drawSide = (startX, rows) => {
    let cursor = y + 4
    setFont(doc, 8.8)
    doc.fillColor(TITLE).text(rows[0][0], startX, cursor, { width: NAME_LABEL_WIDTH, lineBreak: false })
    doc.fillColor(INK).text(clean(rows[0][1] || '—', warnings), startX + NAME_LABEL_WIDTH, cursor, {
      width: valueWidth - NAME_LABEL_WIDTH,
      lineBreak: true,
    })
    cursor += Math.max(30, nameHeight)

    setFont(doc, 8.2)
    doc.fillColor(TITLE).text(rows[1][0], startX, cursor + 4, { width: taxLabelWidth, lineBreak: false })
    doc.fillColor(INK).text(clean(rows[1][1] || '—', warnings), startX + taxLabelWidth, cursor + 4, {
      width: valueWidth - taxLabelWidth,
      lineBreak: true,
    })
  }

  drawSide(x0 + labelWidth + 6, buyer)
  drawSide(x0 + half + labelWidth + 6, seller)

  return y + height
}

function itemWidths() {
  const total = PAGE_W - MARGIN * 2
  const widths = ITEM_COLS.map(([, ratio]) => Math.round(total * ratio * 100) / 100)
  widths[0] += total - widths.reduce((sum, width) => sum + width, 0)
  return widths
}

function itemValues(item) {
  return [
    item.name,
    item.spec,
    item.unit,
    num(item.qty),
    num(item.price),
    money(item.amount),
    rate(item.rate),
    money(item.tax),
  ]
}

function drawItemHeader(doc, x0, y) {
  const widths = itemWidths()
  const width = widths.reduce((sum, value) => sum + value, 0)
  const height = 22

  setFont(doc, 7.6)
  doc.fillColor(TITLE)
  let x = x0
  for (let index = 0; index < ITEM_COLS.length; index += 1) {
    doc.text(ITEM_COLS[index][0], x, y + 6, {
      width: widths[index],
      align: 'center',
      lineBreak: false,
    })
    if (index < ITEM_COLS.length - 1) {
      line(doc, x + widths[index], y, x + widths[index], y + height, LINE, 0.6)
    }
    x += widths[index]
  }
  line(doc, x0, y + height, x0 + width, y + height, LINE, 0.6)
  return y + height
}

function drawItemRow(doc, item, x0, y, warnings) {
  const widths = itemWidths()
  const values = itemValues(item)

  setFont(doc, 8.4)
  const heights = values.map((value, index) => (
    doc.heightOfString(clean(value || '—', warnings), { width: widths[index] - 6 })
  ))
  const rowHeight = Math.max(21, Math.max(...heights) + 8)
  const width = widths.reduce((sum, value) => sum + value, 0)

  let x = x0
  doc.fillColor(INK)
  for (let index = 0; index < values.length; index += 1) {
    doc.text(clean(values[index] || '—', warnings), x + 3, y + 4, {
      width: widths[index] - 6,
      align: ITEM_ALIGN[index],
      lineBreak: true,
    })
    if (index < values.length - 1) {
      line(doc, x + widths[index], y, x + widths[index], y + rowHeight, LINE_SOFT, 0.4)
    }
    x += widths[index]
  }
  line(doc, x0, y + rowHeight, x0 + width, y + rowHeight, LINE_SOFT, 0.4)
  return y + rowHeight
}

function drawItems(doc, invoice, warnings, y) {
  const x0 = MARGIN
  const widths = itemWidths()
  const width = widths.reduce((sum, value) => sum + value, 0)
  let pageTop = y
  let cursor = drawItemHeader(doc, x0, y)

  if (!invoice.items.length) {
    setFont(doc, 8.4)
    doc.fillColor(INK).text('（XML 中无明细行）', x0 + 3, cursor + 5, {
      width: width - 6,
      align: 'center',
      lineBreak: false,
    })
    cursor += 21
  } else {
    for (const item of invoice.items) {
      setFont(doc, 8.4)
      const height = Math.max(21, Math.max(...itemValues(item).map((value, index) => (
        doc.heightOfString(clean(value || '—', warnings), { width: widths[index] - 6 })
      ))) + 8)

      if (cursor + height > BOTTOM) {
        rect(doc, x0, pageTop, width, cursor - pageTop)
        addPage(doc)
        const next = drawHeader(doc, invoice, warnings, true)
        pageTop = next
        cursor = drawItemHeader(doc, x0, pageTop)
      }
      cursor = drawItemRow(doc, item, x0, cursor, warnings)
    }
  }

  const bottom = Math.max(cursor, ITEMS_MIN_BOTTOM)
  rect(doc, x0, pageTop, width, bottom - pageTop)
  return bottom
}

function drawSums(doc, invoice, warnings, y) {
  const x0 = MARGIN
  const x1 = PAGE_W - MARGIN
  const widths = itemWidths()
  const sumRow = 28
  const upperRow = 28
  const top = ensureSpace(doc, invoice, warnings, y, sumRow + upperRow)

  rect(doc, x0, top, x1 - x0, sumRow)
  setFont(doc, 9)
  doc.fillColor(TITLE).text('合计', x0 + 6, top + 8, { lineBreak: false })

  const amountX = x0 + widths.slice(0, 5).reduce((sum, value) => sum + value, 0)
  const taxX = x0 + widths.slice(0, 7).reduce((sum, value) => sum + value, 0)
  doc.fillColor(INK).text(`¥${money(invoice.totals.amount)}`, amountX, top + 8, {
    width: widths[5] - 4,
    align: 'right',
    lineBreak: false,
  })
  doc.fillColor(INK).text(`¥${money(invoice.totals.tax)}`, taxX, top + 8, {
    width: widths[7] - 4,
    align: 'right',
    lineBreak: false,
  })

  const upperY = top + sumRow
  rect(doc, x0, upperY, x1 - x0, upperRow)
  line(doc, x0 + 120, upperY, x0 + 120, upperY + upperRow, LINE_SOFT, 0.4)
  line(doc, x1 - 160, upperY, x1 - 160, upperY + upperRow, LINE_SOFT, 0.4)

  setFont(doc, 8.8)
  doc.fillColor(TITLE).text('价税合计（大写）', x0 + 6, upperY + 8, { lineBreak: false })
  doc.fillColor(INK).text(clean(invoice.totals.upper || '—', warnings), x0 + 128, upperY + 7, {
    width: x1 - x0 - 128 - 164,
    lineBreak: false,
  })
  setFont(doc, 9.2)
  doc.fillColor(INK).text(`（小写）¥${money(invoice.totals.total)}`, x1 - 156, upperY + 7, {
    width: 150,
    align: 'right',
    lineBreak: false,
  })

  return upperY + upperRow
}

function drawRemark(doc, invoice, warnings, y) {
  const x0 = MARGIN
  const x1 = PAGE_W - MARGIN
  const labelWidth = 24
  setFont(doc, 8.6)
  const textHeight = invoice.other.remark
    ? doc.heightOfString(clean(invoice.other.remark, warnings), { width: x1 - x0 - labelWidth - 18 })
    : 0
  const height = Math.max(42, textHeight + 12)
  const top = ensureSpace(doc, invoice, warnings, y, height)

  rect(doc, x0, top, x1 - x0, height)
  line(doc, x0 + labelWidth, top, x0 + labelWidth, top + height, LINE, 0.6)
  drawVertical(doc, '备注', x0 + 2, top, labelWidth - 4, height, 8.4)
  if (invoice.other.remark) {
    doc.fillColor(INK).text(clean(invoice.other.remark, warnings), x0 + labelWidth + 6, top + 6, {
      width: x1 - x0 - labelWidth - 18,
      lineBreak: true,
    })
  }

  return top + height
}

function drawDrawer(doc, invoice, warnings, y) {
  const x0 = MARGIN
  const top = y + 18 > BOTTOM ? ensureSpace(doc, invoice, warnings, y, 18) : y
  setFont(doc, 9)
  const label = '开票人：'
  doc.fillColor(TITLE).text(label, x0, top + 6, { lineBreak: false })
  doc.fillColor(INK).text(clean(invoice.other.drawer || '—', warnings), x0 + doc.widthOfString(label), top + 6, {
    lineBreak: false,
  })
  return top + 18
}

function drawExtras(doc, invoice, warnings, y) {
  const rows = []
  const labels = Object.values(invoice.other.labels || {}).filter(Boolean)
  const extraLabels = (invoice.other.extraLabels || [])
    .filter((item) => item.name)
    .map((item) => `${item.type || '标签'}：${item.name}`)
  const labelText = [...labels, ...extraLabels].join('；')
  if (labelText) rows.push(`标签：${labelText}`)

  const specific = invoice.other.specific || []
  if (specific.length) {
    rows.push(`特定业务：${specific.map((item) => `${item.label}：${item.value}`).join('；')}`)
  }

  const unknown = invoice.other.unknown || []
  if (unknown.length) {
    rows.push(`其他字段：${unknown.map((item) => `${item.path}：${item.value}`).join('；')}`)
  }

  if (!rows.length) return y

  setFont(doc, 7.2)
  const height = rows.reduce(
    (sum, row) => sum + doc.heightOfString(clean(row, warnings), { width: PAGE_W - MARGIN * 2 }),
    6,
  )
  const top = ensureSpace(doc, invoice, warnings, y + 4, height)
  let cursor = top
  doc.fillColor(INK)
  for (const row of rows) {
    doc.text(clean(row, warnings), MARGIN, cursor, {
      width: PAGE_W - MARGIN * 2,
      lineBreak: true,
    })
    cursor = doc.y + 2
  }
  return cursor
}

function drawLegal(doc, invoice, warnings, y) {
  const x0 = MARGIN
  const x1 = PAGE_W - MARGIN
  const paragraphs = [
    '依据《关于规范电子会计凭证报销入账归档的通知》（财会〔2020〕6号）和《会计档案管理办法》（财政部 国家档案局令第79号），符合规定且含数字签名的数电票 XML 可仅以电子形式报销入账归档，无须另以纸质形式保存；以 PDF、OFD 打印件入账的，应同时保存 XML 原件。',
    '本页由发票匣子将 XML 数据排版成可读票面，仅用于核对和打印，不是发票原件，不具备法律效力；请以带数字签名的 XML 原件为准。本工具不验签、不判断真伪。',
  ]

  setFont(doc, 7)
  const bodyHeight = paragraphs.reduce(
    (sum, paragraph) => sum + doc.heightOfString(paragraph, { width: x1 - x0 }) + 2,
    12,
  )
  const top = ensureSpace(doc, invoice, warnings, y + 8, bodyHeight)

  doc.save()
  doc.moveTo(x0, top).lineTo(x1, top).dash(2, { space: 2 }).strokeColor(LINE).lineWidth(0.6).stroke()
  doc.undash()
  doc.restore()

  let cursor = top + 4
  for (let index = 0; index < paragraphs.length; index += 1) {
    setFont(doc, 7)
    doc.fillColor(WEAK).text(paragraphs[index], x0, cursor, { width: x1 - x0, lineBreak: true })
    const nextY = doc.y + 2

    if (index === 1) {
      const brand = '发票匣子'
      const brandX = x0 + doc.widthOfString('本页由')
      const brandW = doc.widthOfString(brand)
      doc.save()
      doc.moveTo(brandX, cursor + 8).lineTo(brandX + brandW, cursor + 8).lineWidth(0.4).strokeColor(TITLE).stroke()
      doc.restore()
      doc.link(brandX, cursor - 1, brandW, 9, 'https://fapiaoxiazi.com/')
    }

    cursor = nextY
  }
  return cursor
}

function ensureSpace(doc, invoice, warnings, y, height) {
  if (y + height <= BOTTOM) return y
  addPage(doc)
  return drawHeader(doc, invoice, warnings, true)
}

function renderInvoice(doc, invoice, warnings) {
  let y = drawHeader(doc, invoice, warnings)
  y = drawParty(doc, invoice, warnings, y)
  y = drawItems(doc, invoice, warnings, y)
  y = drawSums(doc, invoice, warnings, y)
  y = drawRemark(doc, invoice, warnings, y)
  y = drawDrawer(doc, invoice, warnings, y)
  y = drawExtras(doc, invoice, warnings, y)
  y = drawLegal(doc, invoice, warnings, y)
  return y
}

function drawFooters(doc) {
  const range = doc.bufferedPageRange()
  if (range.count <= 1) return

  const x1 = PAGE_W - MARGIN
  for (let index = 0; index < range.count; index += 1) {
    doc.switchToPage(range.start + index)
    setFont(doc, 7.2)
    doc.fillColor(WEAK).text(`${index + 1} / ${range.count}`, x1 - 70, PAGE_H - 24, {
      width: 70,
      align: 'right',
      lineBreak: false,
    })
  }
}

export async function createInvoicePdf(invoices, options = {}) {
  const font = options.fontBytes ? new Uint8Array(options.fontBytes) : await loadFont()
  const doc = new PDFDocument({
    size: [PAGE_W, PAGE_H],
    margin: 0,
    compress: true,
    bufferPages: true,
    info: {
      Title: 'XML 发票数据票面',
      Author: '发票匣子',
      Creator: '发票匣子 XML 发票阅读器',
    },
  })
  doc.registerFont(FONT, font)

  const chunks = []
  doc.on('data', (chunk) => chunks.push(chunk))
  const done = new Promise((resolve, reject) => {
    doc.on('end', resolve)
    doc.on('error', reject)
  })

  const warnings = new Set()
  const pageOwners = []

  for (let index = 0; index < invoices.length; index += 1) {
    if (index > 0) addPage(doc)
    const range = doc.bufferedPageRange()
    const firstPage = range.start + range.count - 1
    const invoice = invoices[index]
    renderInvoice(doc, invoice, warnings)
    const after = doc.bufferedPageRange()
    for (let page = firstPage; page < after.start + after.count; page += 1) {
      pageOwners.push({ invoice, last: page === after.start + after.count - 1 })
    }
  }

  drawFooters(doc)
  if (typeof doc.flushPages === 'function') doc.flushPages()
  const pages = pageOwners.length
  doc.end()
  await done

  return {
    blob: new Blob(chunks, { type: 'application/pdf' }),
    warnings: [...warnings],
    pages,
  }
}