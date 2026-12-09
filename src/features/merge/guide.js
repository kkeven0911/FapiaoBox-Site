const dialog = document.getElementById('guideDialog')
const openBtn = document.getElementById('guideBtn')
const closeBtn = document.getElementById('guideClose')

const SEEN_KEY = 'fapiaobox-merge-guide-seen'

function openGuide() {
  if (!dialog) return
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal()
  } else {
    dialog.setAttribute('open', '')
  }
  dialog.focus()
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* 隐私模式无法记住已看过，下次仍会弹出 */
  }
}

function closeGuide() {
  if (!dialog) return
  if (typeof dialog.close === 'function' && dialog.open) dialog.close()
  else dialog.removeAttribute('open')
}

if (dialog && openBtn && closeBtn) {
  openBtn.addEventListener('click', openGuide)
  closeBtn.addEventListener('click', closeGuide)
  dialog.addEventListener('click', (event) => {
    // 点击弹窗外的遮罩关闭；点图片不关
    if (event.target === dialog) closeGuide()
  })

  let seen = false
  try {
    seen = localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    seen = false
  }

  if (!seen) {
    const image = dialog.querySelector('img')
    const imageReady = image && !image.complete
      ? new Promise((resolve) => {
          image.addEventListener('load', resolve, { once: true })
          image.addEventListener('error', resolve, { once: true })
        })
      : Promise.resolve()
    imageReady.then(openGuide)
  }
}