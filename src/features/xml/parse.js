/** 数电票 XML 入口：安全守卫 → 解码 → DOMParser → 数电票适配器 → 校验 */

import { XML_LIMITS } from './constants.js'
import { decodeXmlBuffer } from './decode.js'
import { parseEInvoice, localName } from './adapters/einvoice.js'
import { checkInvoice } from './validate.js'

const DOCTYPE_OR_ENTITY = /<!\s*(?:DOCTYPE|ENTITY)\b/i

function fail(code, message, detail = {}) {
  return { ok: false, error: { code, message, ...detail } }
}

function asBytes(input) {
  if (input instanceof Uint8Array) return input
  return new Uint8Array(input || 0)
}

function countNodes(doc) {
  if (typeof doc.getElementsByTagName === 'function') {
    return doc.getElementsByTagName('*').length + 1
  }
  let count = 0
  const walk = (node) => {
    count += 1
    for (let i = 0; i < node.childNodes.length; i += 1) {
      if (node.childNodes[i].nodeType === 1) walk(node.childNodes[i])
    }
  }
  if (doc.documentElement) walk(doc.documentElement)
  return count
}

/**
 * @param {{ name?: string, bytes: ArrayBuffer|Uint8Array }} file
 */
export function parseInvoiceXml(file) {
  const name = file?.name || ''
  const bytes = asBytes(file?.bytes)

  if (!bytes.length) return fail('empty', '文件是空的。')
  if (bytes.length > XML_LIMITS.maxFileBytes) {
    return fail('file-too-large', `单个 XML 不能超过 ${XML_LIMITS.maxFileBytes / 1024 / 1024}MB。`)
  }

  const decoded = decodeXmlBuffer(bytes)
  const text = decoded.text

  if (DOCTYPE_OR_ENTITY.test(text)) {
    return fail('doctype', '文件包含 DOCTYPE 或实体声明，出于安全原因已拒绝解析。')
  }

  if (typeof globalThis.DOMParser !== 'function') {
    return fail('no-domparser', '当前环境不支持 XML 解析。')
  }

  let doc
  try {
    doc = new globalThis.DOMParser().parseFromString(text, 'text/xml')
  } catch (error) {
    return fail('malformed', 'XML 格式不完整，无法解析。', {
      detail: String(error?.message || error || '').slice(0, 200),
    })
  }

  const rootEl = doc?.documentElement
  const parserErrors = typeof doc?.getElementsByTagName === 'function'
    ? doc.getElementsByTagName('parsererror')
    : null
  if (!rootEl || parserErrors?.length || localName(rootEl).toLowerCase() === 'parsererror') {
    return fail('malformed', 'XML 格式不完整，无法解析。')
  }

  const rootName = localName(rootEl)
  if (rootName !== 'EInvoice') {
    if (rootName === 'Invoice') {
      return fail('unsupported-legacy-vat', '这是旧版增值税 XML，当前只支持数电票 XML。', { rootName })
    }
    return fail('unsupported-format', `不是数电票 XML（根节点：${rootName || '空'}）。`, { rootName })
  }

  const nodes = countNodes(doc)
  if (nodes > XML_LIMITS.maxNodes) {
    return fail('too-many-nodes', 'XML 节点过多，已停止解析。', { nodes })
  }

  try {
    const invoice = parseEInvoice(doc, {
      fileName: name,
      byteLength: bytes.length,
      encoding: decoded.encoding,
    })
    invoice.checks = checkInvoice(invoice)
    return { ok: true, invoice, text, encoding: decoded.encoding }
  } catch (error) {
    return fail('parse-failed', '读取发票字段时出错，请换一个文件。', {
      detail: String(error?.message || error || '').slice(0, 200),
    })
  }
}