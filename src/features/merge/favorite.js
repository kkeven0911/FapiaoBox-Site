const button = document.getElementById('favBtn')
const dialog = document.getElementById('favDialog')
const closeButton = document.getElementById('favClose')
const doneButton = document.getElementById('favDone')
const status = document.getElementById('favStatus')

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

function openDialog(copied) {
  if (!dialog) return
  if (status) {
    status.textContent = copied
      ? '本站链接已复制，去收藏夹粘贴即可'
      : '复制失败，请手动复制地址栏里的网址'
  }
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal()
  } else {
    dialog.setAttribute('open', '')
  }
  dialog.focus()
}

function closeDialog() {
  if (!dialog) return
  if (typeof dialog.close === 'function' && dialog.open) dialog.close()
  else dialog.removeAttribute('open')
}

if (button && dialog) {
  button.addEventListener('click', async () => {
    const copied = await copySiteLink()
    openDialog(copied)
  })
  closeButton?.addEventListener('click', closeDialog)
  doneButton?.addEventListener('click', closeDialog)
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog()
  })
}