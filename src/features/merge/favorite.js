const button = document.getElementById('favBtn')

const SITE_URL = `${location.origin}/`

async function copySiteLink() {
  try {
    await navigator.clipboard.writeText(SITE_URL)
    return true
  } catch {
    // 非安全上下文或权限被拒时退回 execCommand
    const input = document.createElement('textarea')
    input.value = SITE_URL
    input.style.position = 'fixed'
    input.style.opacity = '0'
    document.body.append(input)
    input.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    input.remove()
    return ok
  }
}

if (button) {
  button.addEventListener('click', async () => {
    const copied = await copySiteLink()
    alert(
      [
        '请按 Ctrl+D（Mac 用户按 Cmd+D）收藏本站！',
        '',
        copied
          ? '本站链接已复制，也可以粘贴到收藏夹。'
          : '复制失败，请手动复制地址栏里的网址。',
        '下次打开收藏可直接使用工具 😉',
      ].join('\n'),
    )
  })
}