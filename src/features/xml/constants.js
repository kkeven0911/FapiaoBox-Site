/** 数电票 XML 工具的限制与常量（浏览器与 Node 测试共用） */

export const XML_LIMITS = {
  maxFiles: 40,
  maxFileBytes: 5 * 1024 * 1024,
  maxTotalBytes: 30 * 1024 * 1024,
  maxNodes: 50000,
}

export const XML_ACCEPT = '.xml,application/xml,text/xml'

/** A4 横向，与桌面版数据票面一致 */
export const PDF_PAGE = { width: 842, height: 595 }

/** R2 上的字体：先复用 OFD 引擎同款，后续再迁到独立稳定地址 */
export const NOTO_FONT_URL = 'https://dl.fapiaobox.download/ofd/0.2.7/NotoSansSC-Regular.ttf'