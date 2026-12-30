import ticketRules from '../../data/ticket-keywords.json'
import { getPdfjs } from './engines.js'

export async function fileHash(bytes) {
    try {
      const digest = await crypto.subtle.digest('SHA-256', bytes)
      return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
    } catch {
      return ''
    }
  }

export function invoiceKeyFromText(text) {
    const flat = text.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    if (!/发\s*票\s*号\s*码/.test(flat)) return ''
    const tokens = new Set()
    const re = /(?:^|[^\d])(\d{20})(?!\d)/g
    let hit
    while ((hit = re.exec(flat))) tokens.add(hit[1])
    return tokens.size === 1 ? [...tokens][0] : ''
  }

export function lineValue(entries, label) {
    const inline = label.str.match(/[:：]\s*(.+)$/)
    if (inline && inline[1].trim()) return inline[1].trim()
    const right = entries
      .filter((entry) => entry !== label && entry.x > label.x - 2 && Math.abs(entry.y - label.y) <= 3)
      .sort((a, b) => a.x - b.x)
    let value = ''
    let end = label.x + label.w
    for (const entry of right) {
      const text = entry.str.trim()
      if (!text) continue
      if (/名称|统一社会信用代码|购买方|销售方|发票号码|开票日期|填开单位/.test(text)) break
      if (value && entry.x - end > 10) break
      end = entry.x + entry.w
      if (/^[:：]+$/.test(text)) continue
      value += text
    }
    return value.trim()
  }

export function amountNear(entries, label) {
    const right = entries
      .filter((entry) => entry !== label && entry.x > label.x - 2 && Math.abs(entry.y - label.y) <= 4)
      .sort((a, b) => a.x - b.x)
      .map((entry) => entry.str)
      .join('')
      .replace(/\s+/g, '')
    const match = right.match(/[¥￥]?\s*([\d,]+\.\d{2})/)
    return match ? match[1] : ''
  }

export function amountFromText(text) {
    const compact = text.replace(/\s+/g, '')
    let match
    if ((match = compact.match(/[（(]小写[）)]\s*[¥￥]?\s*([\d,]+\.\d{2})/))) return match[1]
    if ((match = compact.match(/票价[:：]?\s*[¥￥]\s*([\d,]+\.\d{2})/))) return match[1]
    const cny = [...compact.matchAll(/CNY([\d,]+\.\d{2})/g)]
    if (cny.length) return cny[cny.length - 1][1]
    if ((match = compact.match(/合计([\d,]+\.\d{2})元/))) return match[1]
    if ((match = compact.match(/合计[\s\S]{0,40}?[¥￥]([\d,]+\.\d{2})/))) return match[1]
    return ''
  }

export function pageInvoice(entries, pageWidth) {
    const info = { number: '', goods: '', buyer: '', seller: '', amount: '', date: '' }
    const goods = new Set()
    for (const entry of entries) {
      const text = entry.str.trim()
      if (!text) continue
      // 数电/增值税发票的项目行形如「*运输服务*客运服务费」
      if (/^\*[^*]+\*/.test(text)) goods.add(text)
      if (/^发\s*票\s*号\s*码/.test(text)) {
        const value = lineValue(entries, entry)
        const match = value.match(/(?:^|[^\d])(\d{20})(?!\d)/) || value.match(/(?:^|[^\d])(\d{8})(?!\d)/)
        if (match) info.number = match[1]
      } else if (/购买方名称|销售方名称|^名\s*称/.test(text)) {
        const value = lineValue(entries, entry)
        if (!value) continue
        if (/购买方/.test(text) || (!/销售方/.test(text) && entry.x < pageWidth / 2)) {
          if (!info.buyer) info.buyer = value
        } else if (!info.seller) {
          info.seller = value
        }
      } else if (/[（(]\s*小\s*写\s*[）)]/.test(text)) {
        const value = amountNear(entries, entry)
        if (value) info.amount = value
      } else if (/^票\s*价/.test(text) && !info.amount) {
        const value = amountNear(entries, entry)
        if (value) info.amount = value
      } else if (/填开单位/.test(text) && !info.seller) {
        info.seller = lineValue(entries, entry)
      } else if (/开票日期|填开日期/.test(text) && !info.date) {
        const value = lineValue(entries, entry)
        const match = value.match(/20\d{2}年\d{1,2}月\d{1,2}日/) || value.match(/20\d{2}-\d{1,2}-\d{1,2}/)
        if (match) info.date = match[0]
      }
    }
    const text = entries.map((entry) => entry.str).join(' ')
    if (!info.amount) info.amount = amountFromText(text)
    if (!info.date) {
      const match = text.match(/20\d{2}年\d{1,2}月\d{1,2}日/)
      if (match) info.date = match[0]
    }
    info.goods = [...goods]
      .map((item, index) => (index === 0 ? item : item.replace(/^\*[^*]+\*/, '')))
      .join('、')
    return info
  }

export const TYPE_LABELS = {
    digital_general: '数电普票',
    digital_special: '数电专票',
    vat_general: '电子普票',
    vat_special: '电子专票',
    flight_itinerary: '航空行程单',
    railway: '铁路客票',
    taxi_itinerary: '打车行程单',
    toll: '通行费',
    fiscal_receipt: '财政票据',
    blockchain: '区块链发票',
    quota_invoice: '定额发票',
  }

export const NON_INVOICE = ['报价单', '合同', '协议', '确认单', '对账单']

export const normText = (text) => (text || '').normalize('NFKC').replace(/\s+/g, '')

export function kwHit(text, keyword) {
    if (!keyword) return 0
    if (text.includes(keyword)) return 2
    if (keyword.length < 4) return 0
    const n = keyword.length
    for (let i = 0; i + n <= text.length; i += 1) {
      const slice = text.slice(i, i + n)
      let diff = 0
      for (let j = 0; j < n && diff <= 1; j += 1) if (slice[j] !== keyword[j]) diff += 1
      if (diff <= 1) return 1
    }
    return 0
  }

export function detectType(pageText) {
    const text = normText(pageText)
    if (!text) return null
    for (const word of NON_INVOICE) if (text.includes(word) && !text.includes('发票')) return null
    let best = null
    let score = 0
    for (const rule of ticketRules) {
      for (const keyword of rule.keywords || []) {
        const hit = kwHit(text, normText(keyword))
        const value = normText(keyword).length * (hit === 2 ? 1 : hit === 1 ? 0.6 : 0)
        if (value > score) {
          best = rule
          score = value
        }
      }
    }
    if (!best) return null
    return {
      key: best.key,
      label: TYPE_LABELS[best.key] || best.label || best.key,
      conf: Math.min(0.98, Math.round((0.6 + score * 0.05) * 100) / 100),
    }
  }

export async function pdfMeta(bytes) {
    let task
    try {
      const pdfjs = await getPdfjs()
      task = pdfjs.getDocument({
        data: bytes.slice(0),
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
        wasmUrl: '/pdfjs/wasm/',
      })
const doc = await task.promise
      const invoices = []
      const types = []
      let text = ''
      const limit = Math.min(doc.numPages, 20)
      for (let index = 1; index <= limit; index += 1) {
        const page = await doc.getPage(index)
        const content = await page.getTextContent()
        const entries = content.items
          .filter((item) => typeof item.str === 'string' && item.str.trim())
          .map((item) => ({ x: item.transform[4], y: item.transform[5], w: item.width || 0, str: item.str }))
        const pageText = entries.map((entry) => entry.str).join(' ')
        text += ` ${pageText}`
        types.push(detectType(pageText))
        const info = pageInvoice(entries, page.getViewport({ scale: 1 }).width)
        if (info.number || info.goods || info.buyer || info.seller || info.amount) invoices.push(info)
      }
      const numbers = [...new Set(invoices.map((invoice) => invoice.number).filter((number) => number.length === 20))]
      let invoiceKey = numbers.length === 1 ? numbers[0] : ''
      if (!invoiceKey && invoices.length <= 1) invoiceKey = invoiceKeyFromText(text)
      return { invoiceKey, invoices, types }
    } catch {
      return { invoiceKey: '', invoices: [], types: [] }
    } finally {
      task?.destroy()
    }
  }
