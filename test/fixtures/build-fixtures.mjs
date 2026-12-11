/**
 * 生成解析单测用的合成数电票 XML。
 * 全部使用「某某」虚构主体，不含真实公司名、税号、人名。
 * 运行：node test/fixtures/build-fixtures.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'xml')
fs.mkdirSync(dir, { recursive: true })

const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

function labelsXml(labels, prefix = '') {
  const p = prefix ? `${prefix}:` : ''
  return labels.map(([tag, name, code]) => `
      <${p}${tag}><${p}LabelCode>${esc(code)}</${p}LabelCode><${p}LabelName>${esc(name)}</${p}LabelName></${p}${tag}>`).join('')
}

function itemsXml(items, prefix = '') {
  const p = prefix ? `${prefix}:` : ''
  return items.map((item) => `
    <${p}IssuItemInformation>
      <${p}ItemName>${esc(item.name)}</${p}ItemName>
      <${p}SpecMod>${esc(item.spec || '')}</${p}SpecMod>
      <${p}MeaUnits>${esc(item.unit || '')}</${p}MeaUnits>
      <${p}Quantity>${esc(item.qty || '')}</${p}Quantity>
      <${p}UnPrice>${esc(item.price || '')}</${p}UnPrice>
      <${p}Amount>${esc(item.amount || '')}</${p}Amount>
      <${p}TaxRate>${esc(item.rate || '')}</${p}TaxRate>
      <${p}ComTaxAm>${esc(item.tax || '')}</${p}ComTaxAm>
      <${p}TotaltaxIncludedAmount>${esc(item.total || '')}</${p}TotaltaxIncludedAmount>
      <${p}TaxClassificationCode>${esc(item.taxCode || '')}</${p}TaxClassificationCode>
    </${p}IssuItemInformation>`).join('')
}

function partyInner(kind, party, prefix = '') {
  const p = prefix ? `${prefix}:` : ''
  if (!party) return ''
  return `
      <${p}${kind}IdNum>${esc(party.taxNo || '')}</${p}${kind}IdNum>
      <${p}${kind}Name>${esc(party.name || '')}</${p}${kind}Name>
      <${p}${kind}Addr>${esc(party.addr || '')}</${p}${kind}Addr>
      <${p}${kind}TelNum>${esc(party.tel || '')}</${p}${kind}TelNum>
      <${p}${kind}BankName>${esc(party.bankName || '')}</${p}${kind}BankName>
      <${p}${kind}BankAccNum>${esc(party.bankAcc || '')}</${p}${kind}BankAccNum>`
}

function buildInvoice({
  no,
  issue = '2026-09-28 14:16:05',
  labels,
  buyer,
  seller,
  items,
  totals,
  drawer = '某某',
  remark = '',
  specific = '',
  signature = true,
  prefix = '',
}) {
  const p = prefix ? `${prefix}:` : ''
  const ns = prefix ? ` xmlns:${prefix}="urn:example:einvoice"` : ''
  return `<?xml version="1.0" encoding="UTF-8"?>
<${p}EInvoice${ns}>
  <${p}Header>
    <${p}EIid>${esc(no)}</${p}EIid>
    <${p}Version>1.0</${p}Version>
    <${p}EInvoiceTag>增值税电子发票</${p}EInvoiceTag>
    <${p}InherentLabel>${labelsXml(labels, prefix)}
    </${p}InherentLabel>
    <${p}UndefinedLabel>
      <${p}Label>
        <${p}LabelType>开具方式</${p}LabelType>
        <${p}LabelCode>01</${p}LabelCode>
        <${p}LabelName>电子发票服务平台</${p}LabelName>
      </${p}Label>
    </${p}UndefinedLabel>
  </${p}Header>
  <${p}EInvoiceData>
    <${p}SellerInformation>${partyInner('Seller', seller, prefix)}
    </${p}SellerInformation>
    <${p}BuyerInformation>${partyInner('Buyer', buyer, prefix)}
    </${p}BuyerInformation>
    <${p}BasicInformation>
      <${p}TotalAmWithoutTax>${esc(totals.amount)}</${p}TotalAmWithoutTax>
      <${p}TotalTaxAm>${esc(totals.tax)}</${p}TotalTaxAm>
      <${p}TotalTax-includedAmount>${esc(totals.total)}</${p}TotalTax-includedAmount>
      <${p}TotalTax-includedAmountInChinese>${esc(totals.upper)}</${p}TotalTax-includedAmountInChinese>
      <${p}Drawer>${esc(drawer)}</${p}Drawer>
      <${p}RequestTime>${esc(issue)}</${p}RequestTime>
    </${p}BasicInformation>${itemsXml(items, prefix)}
    <${p}SpecificInformation>${specific}</${p}SpecificInformation>
    <${p}AdditionalInformation><${p}Remark>${esc(remark)}</${p}Remark></${p}AdditionalInformation>
  </${p}EInvoiceData>
  <${p}TaxSupervisionInfo>
    <${p}InvoiceNumber>${esc(no)}</${p}InvoiceNumber>
    <${p}IssueTime>${esc(issue)}</${p}IssueTime>
    <${p}TaxBureauName>某某市税务局</${p}TaxBureauName>
    <${p}TaxBureauCode>13100000000</${p}TaxBureauCode>
  </${p}TaxSupervisionInfo>${signature ? `\n  <${p}TaxBureauSignature>TEST-SIGNATURE</${p}TaxBureauSignature>` : ''}
</${p}EInvoice>
`
}

const seller = {
  taxNo: '91310000MA1FL0000X',
  name: '某某信息技术服务有限公司',
  addr: '某某市某某区某某路 1 号',
  tel: '021-00000000',
  bankName: '某某银行某某支行',
  bankAcc: '0000000000000000',
}

const buyer = {
  taxNo: '91310000MA1FL1111Y',
  name: '某某科技有限公司',
  addr: '某某市某某区某某路 2 号',
  tel: '010-00000000',
}

const generalLabels = [
  ['InIssuType', '蓝字发票', '01'],
  ['GeneralOrSpecialVAT', '普通发票', '02'],
  ['TaxpayerType', '一般纳税人', '03'],
]

const files = {
  'digital-general.xml': buildInvoice({
    no: '24992000000012345678',
    labels: generalLabels,
    buyer,
    seller,
    items: [
      { name: '*信息技术服务*技术服务费', spec: '无', unit: '次', qty: '1', price: '1886.79', amount: '1886.79', rate: '0.06', tax: '113.21', total: '2000.00', taxCode: '3040201000000000000' },
      { name: '*办公用品*打印纸', spec: 'A4', unit: '箱', qty: '2', price: '471.70', amount: '943.40', rate: '0.06', tax: '56.60', total: '1000.00', taxCode: '1090101000000000000' },
    ],
    totals: { amount: '2830.19', tax: '169.81', total: '3000.00', upper: '叁仟圆整' },
    remark: '合同号：某某-2026-001',
  }),

  'digital-special.xml': buildInvoice({
    no: '24992000000012345679',
    labels: [
      ['InIssuType', '蓝字发票', '01'],
      ['GeneralOrSpecialVAT', '增值税专用发票', '02'],
    ],
    buyer,
    seller,
    items: [
      { name: '*信息技术服务*系统维护费', unit: '项', qty: '1', price: '1000.00', amount: '1000.00', rate: '0.13', tax: '130.00', total: '1130.00', taxCode: '3040202000000000000' },
    ],
    totals: { amount: '1000.00', tax: '130.00', total: '1130.00', upper: '壹仟壹佰叁拾圆整' },
  }),

  'red-invoice.xml': buildInvoice({
    no: '24992000000012345680',
    labels: [
      ['InIssuType', '红字发票', '02'],
      ['GeneralOrSpecialVAT', '普通发票', '02'],
    ],
    buyer,
    seller,
    items: [
      { name: '*信息技术服务*技术服务费（红冲）', unit: '次', qty: '1', price: '-1000.00', amount: '-1000.00', rate: '0.13', tax: '-130.00', total: '-1130.00', taxCode: '3040201000000000000' },
    ],
    totals: { amount: '-1000.00', tax: '-130.00', total: '-1130.00', upper: '壹仟壹佰叁拾圆整' },
  }),

  'railway.xml': buildInvoice({
    no: '24992000000012345681',
    labels: [
      ['InIssuType', '蓝字发票', '01'],
      ['GeneralOrSpecialVAT', '铁路电子客票', '04'],
    ],
    buyer,
    seller: { ...seller, name: '某某铁路客运有限公司' },
    items: [
      { name: '*运输服务*铁路旅客运输', unit: '张', qty: '1', price: '507.34', amount: '507.34', rate: '0.09', tax: '45.66', total: '553.00', taxCode: '3010100000000000000' },
    ],
    totals: { amount: '507.34', tax: '45.66', total: '553.00', upper: '伍佰伍拾叁圆整' },
    specific: `
      <Railway>
        <TrainNumber>G1234</TrainNumber>
        <DepartureStation>某某站</DepartureStation>
        <ArrivalStation>某某南站</ArrivalStation>
        <TravelDate>2026-09-20</TravelDate>
        <SeatClass>二等座</SeatClass>
        <TicketPrice>553.00</TicketPrice>
        <PassengerName>某某</PassengerName>
        <IdNumber>000000000000000000</IdNumber>
      </Railway>`,
  }),

  'flight.xml': buildInvoice({
    no: '24992000000012345682',
    labels: [
      ['InIssuType', '蓝字发票', '01'],
      ['GeneralOrSpecialVAT', '航空运输电子客票行程单', '05'],
    ],
    buyer,
    seller: { ...seller, name: '某某航空服务有限公司' },
    items: [
      { name: '*运输服务*航空旅客运输', unit: '张', qty: '1', price: '917.43', amount: '917.43', rate: '0.09', tax: '82.57', total: '1000.00', taxCode: '3010200000000000000' },
    ],
    totals: { amount: '917.43', tax: '82.57', total: '1000.00', upper: '壹仟圆整' },
    specific: `
      <Flight>
        <FlightNumber>MU1234</FlightNumber>
        <Route>某某-某某</Route>
        <FlightDate>2026-09-18</FlightDate>
        <TicketPrice>1000.00</TicketPrice>
        <PassengerName>某某</PassengerName>
      </Flight>`,
  }),

  'toll.xml': buildInvoice({
    no: '24992000000012345683',
    labels: [
      ['InIssuType', '蓝字发票', '01'],
      ['GeneralOrSpecialVAT', '通行费电子发票', '06'],
    ],
    buyer,
    seller: { ...seller, name: '某某高速公路运营有限公司' },
    items: [
      { name: '*通行费*高速公路通行费', unit: '次', qty: '1', price: '100.00', amount: '100.00', rate: '0.03', tax: '3.00', total: '103.00', taxCode: '3020100000000000000' },
    ],
    totals: { amount: '100.00', tax: '3.00', total: '103.00', upper: '壹佰零叁圆整' },
    specific: `
      <Toll>
        <EntryStation>某某入口</EntryStation>
        <ExitStation>某某出口</ExitStation>
        <LicensePlate>某某A00000</LicensePlate>
        <TollAmount>103.00</TollAmount>
      </Toll>`,
  }),

  'tax-exempt.xml': buildInvoice({
    no: '24992000000012345684',
    labels: [
      ['InIssuType', '蓝字发票', '01'],
      ['GeneralOrSpecialVAT', '普通发票', '02'],
    ],
    buyer,
    seller,
    items: [
      { name: '*医疗服务*健康咨询', unit: '次', qty: '1', price: '100.00', amount: '100.00', rate: '不征税', tax: '0.00', total: '100.00', taxCode: '3070100000000000000' },
    ],
    totals: { amount: '100.00', tax: '0.00', total: '100.00', upper: '壹佰圆整' },
  }),

  'no-buyer.xml': buildInvoice({
    no: '24992000000012345685',
    labels: generalLabels,
    buyer: null,
    seller,
    items: [
      { name: '*生活服务*洗衣费', unit: '次', qty: '1', price: '47.17', amount: '47.17', rate: '0.06', tax: '2.83', total: '50.00', taxCode: '3070200000000000000' },
    ],
    totals: { amount: '47.17', tax: '2.83', total: '50.00', upper: '伍拾圆整' },
  }),

  'namespaced.xml': buildInvoice({
    no: '24992000000012345686',
    labels: generalLabels,
    buyer,
    seller,
    items: [
      { name: '*信息技术服务*技术服务费', unit: '次', qty: '1', price: '1886.79', amount: '1886.79', rate: '0.06', tax: '113.21', total: '2000.00', taxCode: '3040201000000000000' },
    ],
    totals: { amount: '1886.79', tax: '113.21', total: '2000.00', upper: '贰仟圆整' },
    prefix: 'ns',
  }),

  'gbk-source.xml': buildInvoice({
    no: '24992000000012345687',
    issue: '2026-10-01 09:30:00',
    labels: generalLabels,
    buyer,
    seller,
    items: [
      { name: '*信息技术服务*技术服务费', unit: '次', qty: '1', price: '1886.79', amount: '1886.79', rate: '0.06', tax: '113.21', total: '2000.00', taxCode: '3040201000000000000' },
    ],
    totals: { amount: '1886.79', tax: '113.21', total: '2000.00', upper: '贰仟圆整' },
    remark: '中文编码测试',
  }),
}

for (const [name, xml] of Object.entries(files)) {
  fs.writeFileSync(path.join(dir, name), xml, 'utf8')
  console.log('wrote', name)
}