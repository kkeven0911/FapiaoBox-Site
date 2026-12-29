(() => {
  let clicks = 0
  let clickTimer = 0
  let keys = ''
  let keyTimer = 0

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-admin-entry]') : null
    if (!target) return

    clicks += 1
    window.clearTimeout(clickTimer)

    if (clicks >= 5) {
      clicks = 0
      window.location.assign('/admin/')
      return
    }

    clickTimer = window.setTimeout(() => {
      clicks = 0
    }, 3000)
  })

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (!/^[a-z]$/i.test(event.key)) return

    const target = event.target
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return

    keys = (keys + event.key.toLowerCase()).slice(-5)
    window.clearTimeout(keyTimer)

    if (keys === 'admin') {
      keys = ''
      window.location.assign('/admin/')
      return
    }

    keyTimer = window.setTimeout(() => {
      keys = ''
    }, 2000)
  })
})()