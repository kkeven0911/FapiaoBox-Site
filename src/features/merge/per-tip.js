import { input } from './dom.js'
export const perTip = document.getElementById('perTip')
export const perTipSheet = document.getElementById('perTipSheet')
export function movePerTip(label) {
    const count = Number(label.querySelector('input').value)
    perTipSheet.dataset.per = String(count)
    perTip.classList.toggle('is-landscape', count === 1 || count === 4)
    perTip.hidden = false
    const anchor = label.getBoundingClientRect()
    const tip = perTip.getBoundingClientRect()
    const left = Math.min(
      Math.max(8, anchor.left + anchor.width / 2 - tip.width / 2),
      window.innerWidth - tip.width - 8,
    )
    const above = anchor.top - tip.height - 8
    const below = above < 8
    perTip.style.left = `${Math.round(left)}px`
    perTip.style.top = `${Math.round(below ? anchor.bottom + 8 : above)}px`
    perTip.classList.toggle('is-below', below)
  }
export const hidePerTip = () => {
    perTip.hidden = true
  }
document.querySelectorAll('.per-grid label').forEach((label) => {
    label.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') movePerTip(label)
    })
    label.addEventListener('pointerleave', hidePerTip)
  })
window.addEventListener('scroll', hidePerTip, true)
  /* 拖文件到舞台任意位置都能添加 */
  ;