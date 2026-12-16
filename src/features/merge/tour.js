/**
 * 首次使用引导：半透明蒙版 + 目标高亮 + 分步说明。
 * 目标缺失时跳过该步；完成或跳过后写入本地标记，不再自动弹出。
 */
const root = document.getElementById('mergeTour')
const hole = document.getElementById('tourHole')
const card = document.getElementById('tourCard')
const stepEl = document.getElementById('tourStep')
const titleEl = document.getElementById('tourTitle')
const descEl = document.getElementById('tourDesc')
const nextEl = document.getElementById('tourNext')
const prevEl = document.getElementById('tourPrev')
const skipEl = document.getElementById('tourSkip')
const guideBtn = document.getElementById('guideBtn')

const SEEN_KEY = 'fapiaobox-merge-tour-seen-v1'

const STEPS = [
  {
    selector: '#pick',
    title: '添加发票文件',
    desc: '点这里选择 PDF、OFD 或图片，也可以把文件直接拖进右侧列表。',
  },
  {
    selector: '.per-grid',
    title: '选择每页张数',
    desc: '1–2 张适合票面信息密的发票，3 张适合归档，4 张是横向 A4 的 2×2。',
  },
  {
    selector: '#mergeConfig',
    title: '设置合并方式',
    desc: '按需要保留裁切线、灰色描边和发票序号；不选就是干净的白底。',
  },
  {
    selector: '#stageBody',
    title: '预览核对',
    desc: '添加后在这里逐页核对号码、金额和裁切线，也可以切换连续或按页查看。',
  },
  {
    selector: '#download',
    title: '下载合并后的 PDF',
    desc: '确认无误后点这里导出；合并、转换和下载都在本机浏览器完成。',
  },
]

let active = false
let index = 0
let currentTarget = null

function isSeen() {
  try {
    return localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* 隐私模式下无法记住，下次仍会提示 */
  }
}

function usableTargets() {
  return STEPS.map((step, i) => ({ ...step, index: i })).filter((step) => document.querySelector(step.selector))
}

let steps = []

function position(step) {
  const target = document.querySelector(step.selector)
  if (!target) return
  currentTarget = target

  const rect = target.getBoundingClientRect()
  const pad = 6
  const holeTop = Math.max(4, rect.top - pad)
  const holeLeft = Math.max(4, rect.left - pad)
  hole.style.top = `${holeTop}px`
  hole.style.left = `${holeLeft}px`
  hole.style.width = `${Math.min(window.innerWidth - holeLeft - 8, rect.width + pad * 2)}px`
  hole.style.height = `${Math.min(window.innerHeight - holeTop - 8, rect.height + pad * 2)}px`

  const cardW = card.offsetWidth || 300
  const cardH = card.offsetHeight || 170
  const gap = 14
  const tall = rect.height > window.innerHeight * 0.55
  const below = rect.bottom + gap + cardH < window.innerHeight - 8
  const top = tall
    ? Math.max(12, Math.min(rect.top + 18, window.innerHeight - cardH - 16))
    : below
      ? rect.bottom + gap
      : Math.max(8, rect.top - cardH - gap)
  const left = tall
    ? Math.min(Math.max(12, rect.left + 18), window.innerWidth - cardW - 12)
    : Math.min(
        Math.max(8, rect.left + rect.width / 2 - cardW / 2),
        window.innerWidth - cardW - 8,
      )
  card.style.top = `${Math.round(top)}px`
  card.style.left = `${Math.round(left)}px`
  card.classList.toggle('is-above', !below)
}

function show(i) {
  const step = steps[i]
  if (!step) return close()
  index = i
  stepEl.textContent = `${i + 1} / ${steps.length}`
  titleEl.textContent = step.title
  descEl.textContent = step.desc
  prevEl.disabled = i === 0
  nextEl.textContent = i === steps.length - 1 ? '完成' : '下一步'
  card.focus({ preventScroll: true })
  currentTarget = document.querySelector(step.selector)
  if (currentTarget) {
    const rect = currentTarget.getBoundingClientRect()
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      currentTarget.scrollIntoView({ block: 'center', behavior: 'auto' })
    }
  }
  // 等卡片按新文案完成布局后再定位，避免首帧高度不对
  requestAnimationFrame(() => position(step))
  window.setTimeout(() => position(step), 80)
}

function start() {
  if (active) return
  steps = usableTargets()
  if (!steps.length) return
  active = true
  root.hidden = false
  document.body.classList.add('is-touring')
  show(0)
}

function close() {
  if (!active) return
  active = false
  root.hidden = true
  document.body.classList.remove('is-touring')
  markSeen()
  if (guideBtn) guideBtn.focus({ preventScroll: true })
}

function next() {
  if (index >= steps.length - 1) close()
  else show(index + 1)
}

function prev() {
  if (index > 0) show(index - 1)
}

if (root && hole && card) {
  nextEl?.addEventListener('click', next)
  prevEl?.addEventListener('click', prev)
  skipEl?.addEventListener('click', close)
  guideBtn?.addEventListener('click', start)
  document.addEventListener('keydown', (event) => {
    if (!active) return
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      next()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      prev()
    }
  })
  window.addEventListener('resize', () => {
    if (active) position(steps[index])
  })
  window.addEventListener('scroll', () => {
    if (active) position(steps[index])
  }, true)

  if (!isSeen()) {
    window.setTimeout(start, 700)
  }
}
