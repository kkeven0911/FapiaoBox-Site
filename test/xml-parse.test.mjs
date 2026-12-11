import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'

import { parseInvoiceXml } from '../src/features/xml/parse.js'
import { checkInvoice, toCents, upperToCents } from '../src/features/xml/validate.js'
import { decodeXmlBuffer } from '../src/features/xml/decode.js'

globalThis.DOMParser = DOMParser

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'xml')
const read = (name) => fs.readFileSync(path.join(dir, name))

function parsed(name) {
  const result = parseInvoiceXml({ name, bytes: read(name) })
  assert.equal(result.ok, true, `${name}: ${result.error?.message || ''}`)
  return result.invoice
}

test('普票：字段、明细、标签与校验', () => {
  const invoice = parsed('digital-general.xml')
  assert.equal(invoice.format, 'einvoice')
  assert.equal(invoice.invoiceNo, '24992000000012345678')
  assert.equal(invoice.date, '2026-09-28')
  assert.match(invoice.issueTime, /14:16:05/)
  assert.equal(invoice.type.code, 'digital_general')
  assert.equal(invoice.type.red, false)
  assert.equal(invoice.buyer.name, '某某科技有限公司')
  assert.equal(invoice.buyer.taxNo, '91310000MA1FL1111Y')
  assert.equal(invoice.seller.name, '某某信息技术服务有限公司')
  assert.equal(invoice.items.length, 2)
  assert.equal(invoice.items[0].name, '*信息技术服务*技术服务费')
  assert.equal(invoice.items[0].rate, '0.06')
  assert.equal(invoice.totals.amount, '2830.19')
  assert.equal(invoice.totals.tax, '169.81')
  assert.equal(invoice.totals.total, '3000.00')
  assert.equal(invoice.totals.upper, '叁仟元整')
  assert.equal(invoice.other.labels.InIssuType, '蓝字发票')
  assert.equal(invoice.other.extraLabels.length, 1)
  assert.equal(invoice.other.hasSignature, true)
  assert.equal(invoice.checks.status, 'ok')
  assert.equal(invoice.checks.totalOk, true)
  assert.equal(invoice.checks.itemsOk, true)
  assert.equal(invoice.checks.upperOk, true)
  assert.deepEqual(invoice.checks.issues, [])
})

test('专票：票种识别', () => {
  const invoice = parsed('digital-special.xml')
  assert.equal(invoice.type.code, 'digital_special')
  assert.equal(invoice.type.label, '电子发票（增值税专用发票）')
  assert.equal(invoice.totals.total, '1130.00')
  assert.equal(invoice.checks.status, 'ok')
})

test('红字发票：负金额与大写绝对值互校', () => {
  const invoice = parsed('red-invoice.xml')
  assert.equal(invoice.type.red, true)
  assert.equal(invoice.totals.total, '-1130.00')
  assert.equal(invoice.checks.totalOk, true)
  assert.equal(invoice.checks.upperOk, true)
  assert.equal(invoice.checks.status, 'ok')
})

test('铁路电子客票：特定业务块平铺', () => {
  const invoice = parsed('railway.xml')
  assert.equal(invoice.type.code, 'railway')
  assert.equal(invoice.type.label, '铁路电子客票')
  const labels = invoice.other.specific.map((row) => row.label)
  assert.ok(labels.includes('车次'))
  assert.ok(labels.includes('出发站'))
  const train = invoice.other.specific.find((row) => row.label === '车次')
  assert.equal(train.value, 'G1234')
  assert.equal(invoice.checks.status, 'ok')
})

test('航空行程单：票种识别', () => {
  const invoice = parsed('flight.xml')
  assert.equal(invoice.type.code, 'flight_itinerary')
  assert.equal(invoice.type.label, '航空运输电子客票行程单')
  assert.ok(invoice.other.specific.some((row) => row.label === '航班号' && row.value === 'MU1234'))
})

test('通行费：票种识别', () => {
  const invoice = parsed('toll.xml')
  assert.equal(invoice.type.code, 'toll')
  assert.equal(invoice.totals.total, '103.00')
  assert.ok(invoice.other.specific.some((row) => row.label === '入口站'))
})

test('免税/不征税：税率原样保留，金额仍可校验', () => {
  const invoice = parsed('tax-exempt.xml')
  assert.equal(invoice.items[0].rate, '不征税')
  assert.equal(invoice.items[0].tax, '0.00')
  assert.equal(invoice.totals.total, '100.00')
  assert.equal(invoice.checks.status, 'ok')
  assert.equal(invoice.checks.itemsOk, true)
})

test('无购买方：个人票不误报缺字段', () => {
  const invoice = parsed('no-buyer.xml')
  assert.equal(invoice.buyer.name, '')
  assert.equal(invoice.checks.status, 'ok')
  assert.equal(invoice.checks.issues.length, 0)
})

test('命名空间前缀：字段仍能按局部名读取', () => {
  const invoice = parsed('namespaced.xml')
  assert.equal(invoice.invoiceNo, '24992000000012345686')
  assert.equal(invoice.seller.name, '某某信息技术服务有限公司')
  assert.equal(invoice.items.length, 1)
  assert.equal(invoice.checks.status, 'ok')
})

test('GBK 编码：声明 GBK 的文件能正确解码', () => {
  const invoice = parsed('gbk-encoded.xml')
  assert.equal(invoice.source.encoding, 'gb18030')
  assert.equal(invoice.seller.name, '某某信息技术服务有限公司')
  assert.equal(invoice.other.remark, '中文编码测试')
  assert.equal(invoice.checks.status, 'ok')
})

test('损坏 XML：明确报错而不是抛异常', () => {
  const result = parseInvoiceXml({
    name: 'broken.xml',
    bytes: Buffer.from('<EInvoice><Header>', 'utf8'),
  })
  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'malformed')
})

test('DOCTYPE/ENTITY：安全拒绝', () => {
  const result = parseInvoiceXml({
    name: 'doctype.xml',
    bytes: Buffer.from(
      '<?xml version="1.0"?><!DOCTYPE EInvoice [<!ENTITY x "y">]><EInvoice>&x;</EInvoice>',
      'utf8',
    ),
  })
  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'doctype')
})

test('旧版增值税 XML：提示暂不支持', () => {
  const result = parseInvoiceXml({
    name: 'legacy.xml',
    bytes: Buffer.from('<Invoice><InvoiceHead/></Invoice>', 'utf8'),
  })
  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'unsupported-legacy-vat')
})

test('其他 XML：提示不是数电票', () => {
  const result = parseInvoiceXml({
    name: 'other.xml',
    bytes: Buffer.from('<Root><A>1</A></Root>', 'utf8'),
  })
  assert.equal(result.ok, false)
  assert.equal(result.error.code, 'unsupported-format')
  assert.equal(result.error.rootName, 'Root')
})

test('空文件与超大文件：入口拦截', () => {
  const empty = parseInvoiceXml({ name: 'empty.xml', bytes: new Uint8Array() })
  assert.equal(empty.ok, false)
  assert.equal(empty.error.code, 'empty')

  const huge = parseInvoiceXml({
    name: 'huge.xml',
    bytes: new Uint8Array(5 * 1024 * 1024 + 1),
  })
  assert.equal(huge.ok, false)
  assert.equal(huge.error.code, 'file-too-large')
})

test('金额不一致：校验给出差异，不阻断解析', () => {
  const invoice = parsed('digital-general.xml')
  invoice.totals.total = '3000.05'
  const checks = checkInvoice(invoice)
  assert.equal(checks.status, 'mismatch')
  assert.equal(checks.totalOk, false)
  assert.ok(checks.issues.some((issue) => issue.code === 'total-mismatch'))
  assert.ok(checks.issues.some((issue) => issue.code === 'upper-mismatch'))
})

test('大写金额解析', () => {
  assert.equal(upperToCents('贰仟圆整'), 200000)
  assert.equal(upperToCents('壹万贰仟叁佰肆拾伍元陆角柒分'), 1234567)
  assert.equal(upperToCents('壹佰零叁圆整'), 10300)
  assert.equal(upperToCents('负壹仟元整'), -100000)
  assert.equal(upperToCents('伍角'), 50)
  assert.equal(upperToCents('壹拾万元整'), 10000000)
  assert.equal(upperToCents('无法解析'), null)
})

test('金额字符串解析', () => {
  assert.equal(toCents('1,886.79'), 188679)
  assert.equal(toCents('￥100.00'), 10000)
  assert.equal(toCents(''), null)
  assert.equal(toCents('不征税'), null)
})

test('UTF-16LE BOM：解码后仍是正常 XML', () => {
  const xml = '<?xml version="1.0" encoding="UTF-16"?><EInvoice><Header/></EInvoice>'
  const bytes = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(xml, 'utf16le')])
  const decoded = decodeXmlBuffer(bytes)
  assert.equal(decoded.encoding, 'utf-16le')
  assert.ok(decoded.text.includes('EInvoice'))
})

test('默认命名空间：字段仍能按局部名读取', () => {
  const xml = `<?xml version="1.0"?><EInvoice xmlns="urn:example:einvoice"><Header><InherentLabel><InIssuType><LabelName>蓝字发票</LabelName></InIssuType><GeneralOrSpecialVAT><LabelName>普通发票</LabelName></GeneralOrSpecialVAT></InherentLabel></Header><EInvoiceData><SellerInformation><SellerName>某某公司</SellerName></SellerInformation><BasicInformation><TotalTax-includedAmount>100.00</TotalTax-includedAmount></BasicInformation></EInvoiceData><TaxSupervisionInfo><InvoiceNumber>24992000000012345699</InvoiceNumber><IssueTime>2026-10-02</IssueTime></TaxSupervisionInfo></EInvoice>`
  const result = parseInvoiceXml({ name: 'default-ns.xml', bytes: Buffer.from(xml, 'utf8') })
  assert.equal(result.ok, true)
  assert.equal(result.invoice.invoiceNo, '24992000000012345699')
  assert.equal(result.invoice.seller.name, '某某公司')
  assert.equal(result.invoice.date, '2026-10-02')
})
