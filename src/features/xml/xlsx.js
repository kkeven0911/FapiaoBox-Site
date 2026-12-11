/** 表格导出：一个工作簿，两张工作表（发票汇总 / 发票明细） */

import writeXlsxFile from 'write-excel-file/universal-single-thread'

const STATUS = {
  ok: '一致',
  mismatch: '有差异',
  incomplete: '字段缺失',
}

const SUMMARY_COLUMNS = [
  { label: '发票号码', width: 23, kind: 'id' },
  { label: '发票代码', width: 14, kind: 'id' },
  { label: '校验码', width: 14, kind: 'id' },
  { label: '开票日期', width: 12, kind: 'text' },
  { label: '开票时间', width: 19, kind: 'text' },
  { label: '票种', width: 24, kind: 'text' },
  { label: '红蓝字', width: 9, kind: 'text' },
  { label: '购买方名称', width: 26, kind: 'text' },
  { label: '购买方税号', width: 22, kind: 'id' },
  { label: '销售方名称', width: 26, kind: 'text' },
  { label: '销售方税号', width: 22, kind: 'id' },
  { label: '不含税金额', width: 13, kind: 'money' },
  { label: '税额', width: 12, kind: 'money' },
  { label: '价税合计', width: 13, kind: 'money' },
  { label: '大写金额', width: 26, kind: 'text' },
  { label: '项目摘要', width: 32, kind: 'text' },
  { label: '备注', width: 32, kind: 'text' },
  { label: '开票人', width: 10, kind: 'text' },
  { label: '税务机关', width: 20, kind: 'text' },
  { label: '校验结果', width: 10, kind: 'text' },
  { label: '源文件名', width: 28, kind: 'text' },
]

const DETAIL_COLUMNS = [
  { label: '发票号码', width: 23, kind: 'id' },
  { label: '开票日期', width: 12, kind: 'text' },
  { label: '销售方名称', width: 26, kind: 'text' },
  { label: '项目名称', width: 32, kind: 'text' },
  { label: '规格型号', width: 14, kind: 'text' },
  { label: '单位', width: 8, kind: 'text' },
  { label: '数量', width: 10, kind: 'number' },
  { label: '单价', width: 12, kind: 'number' },
  { label: '金额', width: 13, kind: 'money' },
  { label: '税率', width: 10, kind: 'text' },
  { label: '税额', width: 13, kind: 'money' },
  { label: '价税合计', width: 13, kind: 'money' },
  { label: '税收分类编码', width: 22, kind: 'id' },
  { label: '源文件名', width: 28, kind: 'text' },
]

function headerCell(label) {
  return {
    value: label,
    fontWeight: 'bold',
    backgroundColor: '#F2F4F7',
    textColor: '#1A1C21',
    align: 'center',
  }
}

function textCell(value, extra = {}) {
  return { value: String(value ?? ''), type: String, ...extra }
}

function idCell(value) {
  return { value: String(value ?? ''), type: String, format: '@' }
}

function numberValue(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(String(value).replace(/[,，\s]/g, ''))
  return Number.isFinite(number) ? number : null
}

function moneyCell(value, red = false) {
  const number = numberValue(value)
  if (number === null) return textCell(value)
  return {
    value: number,
    format: '#,##0.00',
    align: 'right',
    ...(red ? { textColor: '#B42318' } : {}),
  }
}

function numberCell(value) {
  const number = numberValue(value)
  if (number === null) return textCell(value)
  return { value: number, align: 'right' }
}

function cellFor(column, value, red) {
  if (column.kind === 'id') return idCell(value)
  if (column.kind === 'money') return moneyCell(value, red)
  if (column.kind === 'number') return numberCell(value)
  return textCell(value, red && column.label === '红蓝字' ? { textColor: '#B42318' } : {})
}

function summaryRow(invoice) {
  const red = invoice.type.red
  const values = [
    invoice.invoiceNo,
    invoice.invoiceCode,
    invoice.checkCode,
    invoice.date,
    invoice.issueTime,
    invoice.type.label,
    red ? '红字' : '蓝字',
    invoice.buyer.name,
    invoice.buyer.taxNo,
    invoice.seller.name,
    invoice.seller.taxNo,
    invoice.totals.amount,
    invoice.totals.tax,
    invoice.totals.total,
    invoice.totals.upper,
    invoice.items.map((item) => item.name).filter(Boolean).join('；'),
    invoice.other.remark,
    invoice.other.drawer,
    invoice.other.taxBureauName,
    STATUS[invoice.checks.status] || '待核对',
    invoice.source.fileName,
  ]
  return SUMMARY_COLUMNS.map((column, index) => cellFor(column, values[index], red))
}

function detailRows(invoice) {
  const red = invoice.type.red
  const items = invoice.items.length
    ? invoice.items
    : [{ name: '（XML 中无明细行）' }]

  return items.map((item) => {
    const values = [
      invoice.invoiceNo,
      invoice.date,
      invoice.seller.name,
      item.name,
      item.spec,
      item.unit,
      item.qty,
      item.price,
      item.amount,
      item.rate,
      item.tax,
      item.total,
      item.taxCode,
      invoice.source.fileName,
    ]
    return DETAIL_COLUMNS.map((column, index) => cellFor(column, values[index], red))
  })
}

const headerRow = (columns) => columns.map((column) => headerCell(column.label))
const columnWidths = (columns) => columns.map((column) => ({ width: column.width }))

export async function createInvoiceWorkbook(invoices) {
  const summary = [headerRow(SUMMARY_COLUMNS)]
  const detail = [headerRow(DETAIL_COLUMNS)]

  for (const invoice of invoices) {
    summary.push(summaryRow(invoice))
    detail.push(...detailRows(invoice))
  }

  return writeXlsxFile([
    {
      sheet: '发票汇总',
      data: summary,
      columns: columnWidths(SUMMARY_COLUMNS),
      stickyRowsCount: 1,
    },
    {
      sheet: '发票明细',
      data: detail,
      columns: columnWidths(DETAIL_COLUMNS),
      stickyRowsCount: 1,
    },
  ]).toBlob()
}