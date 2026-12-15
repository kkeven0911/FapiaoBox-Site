/** 屏幕票面：参考真实电子发票的红色版式，宽 841.89pt（A4 横向） */

function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

export function money(value) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(String(value).replace(/[,，\s]/g, ''))
  if (!Number.isFinite(number)) return String(value)
  return number.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function num(value, digits = 6) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(String(value).replace(/[,，\s]/g, ''))
  if (!Number.isFinite(number)) return String(value)
  if (number === 0) return '0'
  return number.toFixed(digits).replace(/\.?0+$/, '')
}

export function rate(value) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(value)
  if (!Number.isFinite(number)) return String(value)
  return `${Number((number * 100).toFixed(2))}%`
}

function valueOrDash(value) {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

function faceTitle(invoice) {
  if (invoice.type.code === 'digital_general') return '电子发票<XML>'
  if (invoice.type.code === 'digital_special') return '电子发票（增值税专用发票）<XML>'
  return `${invoice.type.label}<XML>`
}

function partyTable(invoice) {
  const table = el('table', 'face-party')
  const colgroup = el('colgroup')
  for (const width of ['3.2%', '46.8%', '3.2%', '46.8%']) {
    const col = el('col')
    col.style.width = width
    colgroup.append(col)
  }

  const buyerRows = [
    ['名称', invoice.buyer.name],
    ['统一社会信用代码/纳税人识别号', invoice.buyer.taxNo],
  ]
  const sellerRows = [
    ['名称', invoice.seller.name],
    ['统一社会信用代码/纳税人识别号', invoice.seller.taxNo],
  ]

  const tbody = el('tbody')
  for (let index = 0; index < 2; index += 1) {
    const row = el('tr')

    if (index === 0) {
      const buyerLabel = el('th', 'face-vert', '购买方信息')
      buyerLabel.rowSpan = 2
      row.append(buyerLabel)
    }
    row.append(partyCell(buyerRows[index]))

    if (index === 0) {
      const sellerLabel = el('th', 'face-vert', '销售方信息')
      sellerLabel.rowSpan = 2
      row.append(sellerLabel)
    }
    row.append(partyCell(sellerRows[index]))

    tbody.append(row)
  }

  table.append(colgroup, tbody)
  return table
}

function partyCell([label, value]) {
  const cell = el('td', 'face-party-cell')
  cell.append(el('span', 'face-key', `${label}：`), document.createTextNode(valueOrDash(value)))
  return cell
}

const ITEM_COLS = [
  ['项目名称', '38%'],
  ['规格型号', '12%'],
  ['单位', '6%'],
  ['数量', '7%'],
  ['单价', '11%'],
  ['金额', '10%'],
  ['税率/征收率', '8%'],
  ['税额', '8%'],
]

function itemColgroup() {
  const colgroup = el('colgroup')
  for (const [, width] of ITEM_COLS) {
    const col = el('col')
    col.style.width = width
    colgroup.append(col)
  }
  return colgroup
}

function itemsTable(invoice) {
  const table = el('table', 'face-items')
  const thead = el('thead')
  const headRow = el('tr')
  for (const [header] of ITEM_COLS) headRow.append(el('th', null, header))
  thead.append(headRow)

  const tbody = el('tbody')
  for (const item of invoice.items) {
    const row = el('tr', 'face-item-row')
    row.append(
      el('td', 'face-item-name', valueOrDash(item.name)),
      el('td', null, valueOrDash(item.spec)),
      el('td', 'face-center', valueOrDash(item.unit)),
      el('td', 'face-num', num(item.qty)),
      el('td', 'face-num', num(item.price)),
      el('td', 'face-num', money(item.amount)),
      el('td', 'face-center', rate(item.rate)),
      el('td', 'face-num', money(item.tax)),
    )
    tbody.append(row)
  }

  if (!invoice.items.length) {
    const row = el('tr', 'face-item-row')
    const cell = el('td', 'face-empty-cell', '（XML 中无明细行）')
    cell.colSpan = ITEM_COLS.length
    row.append(cell)
    tbody.append(row)
  }

  const fillerHeight = Math.max(0, 140 - invoice.items.length * 22)
  if (fillerHeight > 0) {
    const row = el('tr', 'face-items-filler')
    const cell = el('td')
    cell.colSpan = ITEM_COLS.length
    cell.style.height = `${fillerHeight}pt`
    row.append(cell)
    tbody.append(row)
  }

  table.append(itemColgroup(), thead, tbody)
  return table
}

function sums(invoice) {
  const wrap = el('div', 'face-sums')

  const sumTable = el('table', 'face-sum-table')
  const sumBody = el('tbody')
  const sumRow = el('tr', 'face-sum-row')
  const sumLabel = el('td', 'face-sum-label', '合计')
  sumLabel.colSpan = 5
  const sumAmount = el('td', 'face-num', `¥${money(invoice.totals.amount)}`)
  const sumRate = el('td')
  const sumTax = el('td', 'face-num', `¥${money(invoice.totals.tax)}`)
  sumRow.append(sumLabel, sumAmount, sumRate, sumTax)
  sumBody.append(sumRow)
  sumTable.append(itemColgroup(), sumBody)

  const upperTable = el('table', 'face-upper-table')
  const upperBody = el('tbody')
  const upperRow = el('tr')
  upperRow.append(
    el('td', 'face-upper-label', '价税合计（大写）'),
    el('td', 'face-upper-value', valueOrDash(invoice.totals.upper)),
    el('td', 'face-upper-small', `（小写）¥${money(invoice.totals.total)}`),
  )
  upperBody.append(upperRow)
  upperTable.append(upperBody)

  wrap.append(sumTable, upperTable)
  return wrap
}

function remarkTable(invoice) {
  const table = el('table', 'face-remark-table')
  const body = el('tbody')
  const row = el('tr')
  row.append(
    el('th', 'face-vert', '备注'),
    el('td', 'face-remark-cell', invoice.other.remark || ''),
  )
  body.append(row)
  table.append(body)
  return table
}

function extrasBlock(invoice) {
  const rows = []
  const labels = Object.values(invoice.other.labels || {}).filter(Boolean)
  const extraLabels = (invoice.other.extraLabels || [])
    .filter((item) => item.name)
    .map((item) => `${item.type || '标签'}：${item.name}`)
  const labelText = [...labels, ...extraLabels].join('；')
  if (labelText) rows.push(['标签', labelText])

  const specific = invoice.other.specific || []
  if (specific.length) {
    rows.push(['特定业务', specific.map((item) => `${item.label}：${item.value}`).join('；')])
  }

  const unknown = invoice.other.unknown || []
  if (unknown.length) {
    rows.push(['其他字段', unknown.map((item) => `${item.path}：${item.value}`).join('；')])
  }

  if (!rows.length) return null

  const box = el('div', 'face-extras')
  for (const [label, value] of rows) {
    const line = el('div', 'face-extra-row')
    line.append(el('span', 'face-key', `${label}：`), document.createTextNode(value))
    box.append(line)
  }
  return box
}

function legalBlock() {
  const box = el('div', 'face-legal')
  box.append(
    el('p', null, '依据《关于规范电子会计凭证报销入账归档的通知》（财会〔2020〕6号）和《会计档案管理办法》（财政部 国家档案局令第79号），符合规定且含数字签名的数电票 XML 可仅以电子形式报销入账归档，无须另以纸质形式保存；以 PDF、OFD 打印件入账的，应同时保存 XML 原件。'),
  )

  const second = el('p')
  const link = el('a', 'face-legal-link', '发票匣子')
  link.href = 'https://fapiaoxiazi.com/'
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  second.append(
    document.createTextNode('本页由'),
    link,
    document.createTextNode('将 XML 数据排版成可读票面，仅用于核对和打印，不是发票原件，不具备法律效力；请以带数字签名的 XML 原件为准。本工具不验签、不判断真伪。'),
  )
  box.append(second)
  return box
}

export function renderFace(invoice) {
  const sheet = el('div', 'face-sheet face-invoice')

  const head = el('header', 'face-head')
  head.append(el('h2', 'face-title', faceTitle(invoice)))

  const number = el('div', 'face-number')
  const invoiceNoLine = el('div', 'face-no-main')
  invoiceNoLine.append(
    el('span', 'face-key', '发票号码：'),
    document.createTextNode(valueOrDash(invoice.invoiceNo)),
  )
  const dateLine = el('div')
  dateLine.append(
    el('span', 'face-key', '开票日期：'),
    document.createTextNode(valueOrDash(invoice.date)),
  )
  number.append(invoiceNoLine, dateLine)
  head.append(number)

  sheet.append(head, partyTable(invoice), itemsTable(invoice), sums(invoice), remarkTable(invoice))

  const drawer = el('div', 'face-drawer')
  drawer.append(el('span', 'face-key', '开票人：'), document.createTextNode(valueOrDash(invoice.other.drawer)))
  sheet.append(drawer)

  const extras = extrasBlock(invoice)
  if (extras) sheet.append(extras)

  sheet.append(legalBlock())
  return sheet
}