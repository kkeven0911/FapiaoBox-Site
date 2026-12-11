/** 金额校验：一律转「分」做整数运算，避免浮点误差 */

const DIGITS = {
  零: 0, 壹: 1, 贰: 2, 叁: 3, 肆: 4, 伍: 5, 陆: 6, 柒: 7, 捌: 8, 玖: 9,
}

const SMALL_UNITS = { 拾: 10, 佰: 100, 仟: 1000 }

/** 金额字符串 → 分；无法解析返回 null */
export function toCents(value) {
  if (value === null || value === undefined || value === '') return null
  const normalized = String(value)
    .replace(/[,，\s￥¥]/g, '')
    .replace(/^[（(](.+)[）)]$/, '-$1')
  const number = Number(normalized)
  if (!Number.isFinite(number)) return null
  return Math.round(number * 100)
}

/** 中文大写金额 → 分；无法解析返回 null */
export function upperToCents(value) {
  let text = String(value || '')
    .replace(/^人民币/, '')
    .replace(/[圆園]/g, '元')
    .replace(/[正整]/g, '整')
    .replace(/\s/g, '')
  if (!text) return null

  let sign = 1
  if (text.startsWith('负')) {
    sign = -1
    text = text.slice(1)
  }

  let total = 0
  let section = 0
  let number = 0
  let jiao = 0
  let fen = 0
  let seen = false

  for (const ch of text) {
    if (ch in DIGITS) {
      number = DIGITS[ch]
      seen = true
    } else if (ch in SMALL_UNITS) {
      section += (number || 1) * SMALL_UNITS[ch]
      number = 0
      seen = true
    } else if (ch === '万') {
      total += (section + number) * 10000
      section = 0
      number = 0
      seen = true
    } else if (ch === '亿') {
      total = (total + section + number) * 100000000
      section = 0
      number = 0
      seen = true
    } else if (ch === '元') {
      total += section + number
      section = 0
      number = 0
      seen = true
    } else if (ch === '角') {
      jiao = number
      number = 0
      seen = true
    } else if (ch === '分') {
      fen = number
      number = 0
      seen = true
    } else if (ch === '零' || ch === '整') {
      // 占位
    } else {
      return null
    }
  }

  if (!seen) return null
  if (total === 0 && section === 0 && number > 0) total = number
  return sign * (total * 100 + jiao * 10 + fen)
}

function formatCents(cents) {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${(abs / 100).toFixed(2)}`
}

function sumCents(values) {
  let sum = 0
  for (const value of values) {
    const cents = toCents(value)
    if (cents === null) return null
    sum += cents
  }
  return sum
}

function hasValue(value) {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

/**
 * @param {object} invoice 归一化发票
 * @returns {{ totalOk: boolean|null, itemsOk: boolean|null, upperOk: boolean|null, status: string, issues: object[] }}
 */
export function checkInvoice(invoice) {
  const issues = []
  const amount = toCents(invoice.totals?.amount)
  const tax = toCents(invoice.totals?.tax)
  const total = toCents(invoice.totals?.total)

  let totalOk = null
  if (amount !== null && tax !== null && total !== null) {
    const diff = amount + tax - total
    totalOk = Math.abs(diff) <= 1
    if (!totalOk) {
      issues.push({
        code: 'total-mismatch',
        level: 'error',
        message: `不含税金额 + 税额 与价税合计相差 ${formatCents(diff)} 元`,
        diff,
      })
    }
  }

  let itemsOk = null
  const items = invoice.items || []
  if (items.length) {
    const amountSum = sumCents(items.map((item) => item.amount))
    const taxSum = sumCents(items.map((item) => item.tax))
    if (amountSum !== null && amount !== null) {
      const diff = amountSum - amount
      itemsOk = Math.abs(diff) <= 2
      if (!itemsOk) {
        issues.push({
          code: 'items-amount-mismatch',
          level: 'error',
          message: `明细金额合计与不含税金额相差 ${formatCents(diff)} 元`,
          diff,
        })
      }
    }
    if (taxSum !== null && tax !== null) {
      const diff = taxSum - tax
      const ok = Math.abs(diff) <= 2
      itemsOk = itemsOk === null ? ok : itemsOk && ok
      if (!ok) {
        issues.push({
          code: 'items-tax-mismatch',
          level: 'error',
          message: `明细税额合计与税额相差 ${formatCents(diff)} 元`,
          diff,
        })
      }
    }
  }

  let upperOk = null
  if (hasValue(invoice.totals?.upper) && total !== null) {
    const upper = upperToCents(invoice.totals.upper)
    if (upper === null) {
      upperOk = false
      issues.push({
        code: 'upper-unreadable',
        level: 'warn',
        message: '大写金额无法解析，未能与小写互校',
      })
    } else {
      upperOk = Math.abs(Math.abs(upper) - Math.abs(total)) <= 1
      if (!upperOk) {
        issues.push({
          code: 'upper-mismatch',
          level: 'error',
          message: `大写金额 ${formatCents(upper)} 与价税合计 ${formatCents(total)} 不一致`,
          diff: upper - total,
        })
      }
    }
  }

  const missing = []
  if (!hasValue(invoice.invoiceNo)) missing.push('发票号码')
  if (!hasValue(invoice.date)) missing.push('开票日期')
  if (!hasValue(invoice.seller?.name)) missing.push('销售方名称')
  if (!hasValue(invoice.totals?.total)) missing.push('价税合计')
  if (missing.length) {
    issues.push({
      code: 'missing-fields',
      level: 'warn',
      message: `缺少字段：${missing.join('、')}`,
    })
  }

  if (hasValue(invoice.invoiceNo) && !/^\d{20}$/.test(invoice.invoiceNo)) {
    issues.push({
      code: 'invoice-no-format',
      level: 'warn',
      message: '发票号码不是 20 位，请核对',
    })
  }

  if (hasValue(invoice.date)) {
    const parsed = new Date(`${invoice.date}T00:00:00`)
    if (Number.isNaN(parsed.getTime())) {
      issues.push({ code: 'date-invalid', level: 'warn', message: '开票日期格式异常' })
    }
  }

  const hasMismatch = issues.some((issue) => issue.level === 'error')
  const status = hasMismatch ? 'mismatch' : missing.length ? 'incomplete' : 'ok'

  return { totalOk, itemsOk, upperOk, status, issues }
}