/** 复制到剪贴板；http 或旧浏览器下退回 textarea */

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.append(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}

export function attachCopy(button, getText, label = '复制') {
  button.textContent = label
  button.addEventListener('click', async () => {
    const ok = await copyText(getText())
    button.textContent = ok ? '已复制' : '复制失败'
    setTimeout(() => {
      button.textContent = label
    }, 1200)
  })
}