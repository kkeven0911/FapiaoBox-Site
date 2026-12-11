/** 数电票（全电发票）XML → 归一化发票模型 */

export const EINVOICE_ROOT = 'EInvoice'

const TYPE_LABELS = {
  digital_general: '电子发票（普通发票）',
  digital_special: '电子发票（增值税专用发票）',
  railway: '铁路电子客票',
  flight_itinerary: '航空运输电子客票行程单',
  toll: '通行费电子发票',
}

const SPECIFIC_LABELS = {
  TrainNumber: '车次',
  TrainNo: '车次',
  DepartureStation: '出发站',
  ArrivalStation: '到达站',
  TravelDate: '乘车日期',
  SeatClass: '席别',
  SeatType: '席别',
  TicketPrice: '票价',
  FlightNumber: '航班号',
  FlightDate: '航班日期',
  Route: '行程',
  PassengerName: '姓名',
  IdNumber: '证件号',
  IdType: '证件类型',
  EntryStation: '入口站',
  ExitStation: '出口站',
  LicensePlate: '车牌号',
  VehicleType: '车型',
  TollAmount: '通行费金额',
}

export function localName(node) {
  if (!node) return ''
  if (node.localName) return node.localName
  const name = node.nodeName || ''
  return name.includes(':') ? name.split(':').pop() : name
}

export function allByLocal(root, name) {
  if (!root || !name) return []
  const out = []
  if (typeof root.getElementsByTagNameNS === 'function') {
    const list = root.getElementsByTagNameNS('*', name)
    for (let i = 0; i < list.length; i += 1) out.push(list[i])
    return out
  }
  const walk = (node) => {
    for (let i = 0; i < node.childNodes.length; i += 1) {
      const child = node.childNodes[i]
      if (child.nodeType !== 1) continue
      if (localName(child) === name) out.push(child)
      walk(child)
    }
  }
  walk(root)
  return out
}

export function firstByLocal(root, name) {
  return allByLocal(root, name)[0] || null
}

export function textOf(node) {
  if (!node) return ''
  return (node.textContent || '').trim()
}

export function valueOf(root, name) {
  return textOf(firstByLocal(root, name))
}

export function elementChildren(node) {
  const out = []
  if (!node || !node.childNodes) return out
  for (let i = 0; i < node.childNodes.length; i += 1) {
    const child = node.childNodes[i]
    if (child.nodeType === 1) out.push(child)
  }
  return out
}

function readLabels(header) {
  const labels = {}
  const wrap = firstByLocal(header, 'InherentLabel')
  if (!wrap) return labels

  // 用 LabelName 的父节点作为标签键，能兼容「块多一层」的开票平台差异
  for (const label of allByLocal(wrap, 'LabelName')) {
    const key = localName(label.parentNode)
    const value = textOf(label)
    if (key && value) labels[key] = value
  }
  return labels
}

function readExtraLabels(header) {
  const wrap = firstByLocal(header, 'UndefinedLabel')
  if (!wrap) return []
  const out = []
  for (const block of allByLocal(wrap, 'Label')) {
    const name = valueOf(block, 'LabelName')
    if (!name) continue
    out.push({
      type: valueOf(block, 'LabelType'),
      code: valueOf(block, 'LabelCode'),
      name,
    })
  }
  return out
}

function detectType(root, labels) {
  const hay = [
    ...Object.values(labels),
    ...allByLocal(root, 'EInvoiceType').map(textOf),
    ...allByLocal(root, 'GeneralOrSpecialVAT').map(textOf),
    ...allByLocal(root, 'LabelName').map(textOf),
  ].join(' ')

  let code = 'digital_general'
  if (/铁路|火车/.test(hay)) code = 'railway'
  else if (/航空|行程单/.test(hay) || (/客票/.test(hay) && !/铁路/.test(hay))) code = 'flight_itinerary'
  else if (/通行费|收费公路/.test(hay)) code = 'toll'
  else if (/专用发票/.test(hay)) code = 'digital_special'

  return { code, label: TYPE_LABELS[code] }
}

function normalizeDate(value) {
  const match = String(value || '').match(/(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})/)
  if (!match) return ''
  return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`
}

function readItems(root) {
  return allByLocal(root, 'IssuItemInformation').map((block) => ({
    name: valueOf(block, 'ItemName'),
    spec: valueOf(block, 'SpecMod'),
    unit: valueOf(block, 'MeaUnits'),
    qty: valueOf(block, 'Quantity'),
    price: valueOf(block, 'UnPrice'),
    amount: valueOf(block, 'Amount'),
    rate: valueOf(block, 'TaxRate'),
    tax: valueOf(block, 'ComTaxAm'),
    total: valueOf(block, 'TotaltaxIncludedAmount'),
    taxCode: valueOf(block, 'TaxClassificationCode'),
  }))
}

function readSpecific(root) {
  const wrap = firstByLocal(root, 'SpecificInformation')
  if (!wrap) return []
  const rows = []

  const walk = (node, path) => {
    for (const child of elementChildren(node)) {
      const name = localName(child)
      const next = path ? `${path}/${name}` : name
      if (elementChildren(child).length === 0) {
        const value = textOf(child)
        if (value) {
          rows.push({
            path: next,
            label: SPECIFIC_LABELS[name] || name,
            value,
          })
        }
      } else {
        walk(child, next)
      }
    }
  }

  walk(wrap, '')
  return rows.slice(0, 80)
}

function readUnknown(root) {
  const wrap = firstByLocal(root, 'AdditionalInformation')
  if (!wrap) return []
  return elementChildren(wrap)
    .filter((child) => localName(child) !== 'Remark' && textOf(child))
    .map((child) => ({ path: localName(child), value: textOf(child) }))
}

/**
 * @param {Document} doc 已通过 DOMParser 解析的 XML 文档
 * @param {{ fileName?: string, byteLength?: number, encoding?: string }} source
 */
export function parseEInvoice(doc, source = {}) {
  const root = doc.documentElement
  const header = firstByLocal(root, 'Header')
  const supervisor = firstByLocal(root, 'TaxSupervisionInfo')
  const basic = firstByLocal(root, 'BasicInformation')
  const labels = readLabels(header)
  const type = detectType(root, labels)
  const issueTime = valueOf(supervisor, 'IssueTime') || valueOf(basic, 'RequestTime')

  const redHay = [
    labels.InIssuType || '',
    ...Object.values(labels),
    valueOf(header, 'EInvoiceTag'),
  ].join(' ')

  const invoiceNo = valueOf(supervisor, 'InvoiceNumber') || valueOf(root, 'EIid')

  return {
    format: 'einvoice',
    source: {
      fileName: source.fileName || '',
      byteLength: source.byteLength || 0,
      encoding: source.encoding || '',
      version: valueOf(header, 'Version'),
    },
    invoiceNo,
    invoiceCode: '',
    checkCode: '',
    date: normalizeDate(issueTime),
    issueTime,
    type: {
      code: type.code,
      label: type.label,
      red: /红字|红冲/.test(redHay),
    },
    buyer: {
      name: valueOf(root, 'BuyerName'),
      taxNo: valueOf(root, 'BuyerIdNum'),
      addr: valueOf(root, 'BuyerAddr'),
      tel: valueOf(root, 'BuyerTelNum'),
      bankName: valueOf(root, 'BuyerBankName'),
      bankAcc: valueOf(root, 'BuyerBankAccNum'),
    },
    seller: {
      name: valueOf(root, 'SellerName'),
      taxNo: valueOf(root, 'SellerIdNum'),
      addr: valueOf(root, 'SellerAddr'),
      tel: valueOf(root, 'SellerTelNum'),
      bankName: valueOf(root, 'SellerBankName'),
      bankAcc: valueOf(root, 'SellerBankAccNum'),
    },
    items: readItems(root),
    totals: {
      amount: valueOf(root, 'TotalAmWithoutTax'),
      tax: valueOf(root, 'TotalTaxAm'),
      total: valueOf(root, 'TotalTax-includedAmount') || valueOf(root, 'TotalTaxIncludedAmount'),
      upper: (
        valueOf(root, 'TotalTax-includedAmountInChinese')
        || valueOf(root, 'TotalTaxIncludedAmountInChinese')
      ).replace(/圆/g, '元'),
      currency: 'CNY',
    },
    other: {
      drawer: valueOf(basic, 'Drawer') || valueOf(root, 'Drawer'),
      remark: valueOf(root, 'Remark'),
      taxBureauName: valueOf(supervisor, 'TaxBureauName'),
      taxBureauCode: valueOf(supervisor, 'TaxBureauCode'),
      invoiceTag: valueOf(header, 'EInvoiceTag'),
      labels,
      extraLabels: readExtraLabels(header),
      hasSignature: Boolean(firstByLocal(root, 'TaxBureauSignature')),
      specific: readSpecific(root),
      unknown: readUnknown(root),
    },
  }
}