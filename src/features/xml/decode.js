/** XML 字节解码：数电票常见 UTF-8 / UTF-16 / GBK，先看 BOM，再看声明 */

const DECL = /<\?xml[^>]*encoding\s*=\s*["']([^"']+)["']/i

function asBytes(input) {
  if (input instanceof Uint8Array) return input
  return new Uint8Array(input)
}

function asciiHead(bytes, length = 300) {
  let text = ''
  const end = Math.min(bytes.length, length)
  for (let i = 0; i < end; i += 1) text += String.fromCharCode(bytes[i])
  return text
}

export function sniffEncoding(input) {
  const bytes = asBytes(input)
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return 'utf-8'
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le'
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be'

  const declared = (asciiHead(bytes).match(DECL)?.[1] || '').toLowerCase().replace(/[_\s]/g, '-')
  if (!declared) return 'utf-8'
  if (declared === 'gb2312' || declared === 'gbk' || declared === 'gb18030') return 'gb18030'
  if (declared === 'utf8') return 'utf-8'
  if (declared === 'utf-16' || declared === 'utf16') return 'utf-16le'
  if (declared === 'utf-16be' || declared === 'utf16be') return 'utf-16be'
  return declared
}

function bomLength(bytes, encoding) {
  if (encoding === 'utf-8') return bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0
  if (encoding === 'utf-16le' || encoding === 'utf-16be') {
    return (bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff) ? 2 : 0
  }
  return 0
}

/**
 * @param {ArrayBuffer|Uint8Array} input
 * @returns {{ text: string, encoding: string, fallback: boolean }}
 */
export function decodeXmlBuffer(input) {
  const bytes = asBytes(input)
  const encoding = sniffEncoding(bytes)
  const start = bomLength(bytes, encoding)
  try {
    return {
      text: new TextDecoder(encoding).decode(bytes.subarray(start)),
      encoding,
      fallback: false,
    }
  } catch {
    return {
      text: new TextDecoder('utf-8').decode(bytes.subarray(bomLength(bytes, 'utf-8'))),
      encoding: 'utf-8',
      fallback: true,
    }
  }
}