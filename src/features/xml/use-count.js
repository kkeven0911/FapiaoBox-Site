// XML 阅读器匿名使用计数：同一浏览器会话只上报一次，解析成功后调用。
export function pingXmlUse() {
  try {
    if (sessionStorage.getItem('fapiao-xml-counted')) return
    sessionStorage.setItem('fapiao-xml-counted', '1')
  } catch {
    /* 隐私模式下无法用 sessionStorage 就只在内存里挡一次 */
    if (pingXmlUse.done) return
    pingXmlUse.done = true
  }
  fetch('/api/xml-use', { method: 'POST' }).catch(() => {})
}