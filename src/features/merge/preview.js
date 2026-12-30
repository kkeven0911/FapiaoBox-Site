import { ZOOMS } from './constants.js'
import { items } from './state.js'
import { stageBody, emptyEl, pushBusy, popBusy, pager, pageNo, prevPage, nextPage, zoomValue, modeScroll, modePage, downloadBtn, previewStack, currentPer, notice, updateStats, setReady } from './dom.js'
import { getPdfjs } from './engines.js'
import { pingUseCount } from './count.js'
import { merge } from './layout.js'
export let zoomIndex = 1
export let previewDoc = null
export let previewLoading = null
export let previewUrl = ''
export let currentPage = 1
export let timer = 0
export let generation = 0
export let previewCards = []
export let previewObserver = null
export let stackEpoch = 0
export let scrollFrame = 0
export let previewMode = 'page'
export function clearStack() {
    stackEpoch += 1
    if (previewObserver) {
      previewObserver.disconnect()
      previewObserver = null
    }
    previewCards = []
    previewStack.replaceChildren()
    previewStack.hidden = true
    stageBody.scrollTop = 0
    stageBody.scrollLeft = 0
  }
export function clearPreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      previewUrl = ''
    }
    if (previewLoading) {
      previewLoading.destroy()
      previewLoading = null
    }
    previewDoc = null
    clearStack()
    emptyEl.hidden = false
    pager.hidden = true
    prevPage.hidden = true
    nextPage.hidden = true
    setReady(false)
    updateStats(0)
  }
export function setCurrentPage(number) {
    if (!previewDoc) return
    const pages = previewDoc.numPages
    currentPage = Math.min(Math.max(1, number), pages)
    pageNo.textContent = `${currentPage} / ${pages}`
    const many = pages > 1
    pager.hidden = !many
    prevPage.hidden = !many
    nextPage.hidden = !many
    prevPage.disabled = currentPage === 1
    nextPage.disabled = currentPage === pages
  }
export function scrollToPage(number, behavior = 'smooth') {
    const entry = previewCards[number - 1]
    if (!entry) return
    const top = entry.card.getBoundingClientRect().top - stageBody.getBoundingClientRect().top + stageBody.scrollTop
    stageBody.scrollTo({ top: Math.max(0, top - 16), behavior })
  }
export function trackScroll() {
    if (previewMode !== 'scroll') return
    if (scrollFrame) return
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0
      if (!previewCards.length) return
      const box = stageBody.getBoundingClientRect()
      const mid = box.top + box.height / 2
      let best = 1
      let bestDistance = Infinity
      for (const entry of previewCards) {
        const rect = entry.card.getBoundingClientRect()
        const distance = Math.abs((rect.top + rect.bottom) / 2 - mid)
        if (distance < bestDistance) {
          bestDistance = distance
          best = entry.index
        }
      }
      if (best !== currentPage) setCurrentPage(best)
    })
  }
export async function renderCard(entry, token) {
    if (entry.rendered) return
    entry.rendered = true
    try {
      const page = await previewDoc.getPage(entry.index)
      if (token !== stackEpoch) return
      const viewport = page.getViewport({ scale: entry.scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.floor(viewport.width * entry.dpr))
      canvas.height = Math.max(1, Math.floor(viewport.height * entry.dpr))
      await page.render({
        canvasContext: canvas.getContext('2d'),
        viewport,
        transform: entry.dpr === 1 ? undefined : [entry.dpr, 0, 0, entry.dpr, 0, 0],
      }).promise
      if (token !== stackEpoch) return
      entry.card.append(canvas)
      entry.card.classList.add('is-ready')
    } catch (error) {
      entry.rendered = false
      console.error('[merge] preview render failed', entry.index, error)
      if (token === stackEpoch && !entry.card.querySelector('.preview-error')) {
        entry.card.classList.add('is-error')
        const fallback = document.createElement('div')
        fallback.className = 'preview-error'
        fallback.textContent = '预览失败，可下载 PDF 查看'
        entry.card.append(fallback)
      }
    }
  }
export async function buildStack() {
    const token = ++stackEpoch
    if (previewObserver) {
      previewObserver.disconnect()
      previewObserver = null
    }
    previewCards = []
    previewStack.replaceChildren()
    if (!previewDoc) {
      previewStack.hidden = true
      return
    }
    // 用真实内边距算可用区，否则按页模式会比可视区高出一截，白白多出滚动条
    const bodyStyle = getComputedStyle(stageBody)
    const stackStyle = getComputedStyle(previewStack)
    const padX = parseFloat(bodyStyle.paddingLeft) + parseFloat(bodyStyle.paddingRight)
    const padY =
      parseFloat(bodyStyle.paddingTop) +
      parseFloat(bodyStyle.paddingBottom) +
      parseFloat(stackStyle.paddingTop) +
      parseFloat(stackStyle.paddingBottom)
    const availableW = Math.max(240, stageBody.clientWidth - padX)
    const availableH = Math.max(240, stageBody.clientHeight - padY)
    const dpr = Math.min(1.75, window.devicePixelRatio || 1)
    const pages = previewDoc.numPages
    const target = Math.min(Math.max(1, currentPage), pages)
    for (let index = 1; index <= pages; index += 1) {
      const page = await previewDoc.getPage(index)
      if (token !== stackEpoch) return
      const base = page.getViewport({ scale: 1 })
      const scale = Math.min(availableW / base.width, availableH / base.height) * ZOOMS[zoomIndex]
      const card = document.createElement('div')
      card.className = 'preview-page'
      card.dataset.page = String(index)
      card.style.width = `${Math.round(base.width * scale)}px`
      card.style.height = `${Math.round(base.height * scale)}px`
      previewCards.push({ card, index, scale, dpr, rendered: false })
      previewStack.append(card)
    }
    previewStack.hidden = false
    emptyEl.hidden = true
    setCurrentPage(target)
    previewObserver = new IntersectionObserver((entries) => {
      for (const item of entries) {
        if (!item.isIntersecting) continue
        const entry = previewCards.find((candidate) => candidate.card === item.target)
        if (entry) renderCard(entry, token)
      }
    }, { root: stageBody, rootMargin: '700px 0px' })
    for (const entry of previewCards) previewObserver.observe(entry.card)
    requestAnimationFrame(() => {
      if (token !== stackEpoch) return
      scrollToPage(target, 'auto')
      trackScroll()
    })
  }
export async function renderSinglePage(number = currentPage) {
    const token = ++stackEpoch
    if (previewObserver) {
      previewObserver.disconnect()
      previewObserver = null
    }
    previewCards = []
    previewStack.replaceChildren()
    if (!previewDoc) {
      previewStack.hidden = true
      return
    }
    const pages = previewDoc.numPages
    const target = Math.min(Math.max(1, number), pages)
    // 用真实内边距算可用区，否则按页模式会比可视区高出一截，白白多出滚动条
    const bodyStyle = getComputedStyle(stageBody)
    const stackStyle = getComputedStyle(previewStack)
    const padX = parseFloat(bodyStyle.paddingLeft) + parseFloat(bodyStyle.paddingRight)
    const padY =
      parseFloat(bodyStyle.paddingTop) +
      parseFloat(bodyStyle.paddingBottom) +
      parseFloat(stackStyle.paddingTop) +
      parseFloat(stackStyle.paddingBottom)
    const availableW = Math.max(240, stageBody.clientWidth - padX)
    const availableH = Math.max(240, stageBody.clientHeight - padY)
    const page = await previewDoc.getPage(target)
    if (token !== stackEpoch) return
    const base = page.getViewport({ scale: 1 })
    const scale = Math.min(availableW / base.width, availableH / base.height) * ZOOMS[zoomIndex]
    const card = document.createElement('div')
    card.className = 'preview-page'
    card.dataset.page = String(target)
    card.style.width = `${Math.round(base.width * scale)}px`
    card.style.height = `${Math.round(base.height * scale)}px`
    const entry = { card, index: target, scale, dpr: Math.min(1.75, window.devicePixelRatio || 1), rendered: false }
    previewCards.push(entry)
    previewStack.append(card)
    previewStack.hidden = false
    emptyEl.hidden = true
    setCurrentPage(target)
    await renderCard(entry, token)
    if (token === stackEpoch) stageBody.scrollTo({ top: 0, left: 0 })
  }
export function buildPreview() {
    if (!previewDoc) return
    if (previewMode === 'page') return renderSinglePage(currentPage)
    return buildStack()
  }
export function schedule() {
    clearTimeout(timer)
    timer = setTimeout(build, 260)
  }
export async function build() {
    if (!items.length) {
      clearPreview()
      return
    }
    const token = ++generation
    const per = currentPer()
    const options = {
      per,
      cuts: document.getElementById('cut').checked,
      stroke: document.getElementById('stroke').checked,
      serial: document.getElementById('serial').checked,
    }
    pushBusy('正在排版…')
    try {
      const result = await merge(options)
      if (token !== generation) return
      const blob = new Blob([result.bytes], { type: 'application/pdf' })
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      previewUrl = URL.createObjectURL(blob)
      setReady(true)
      updateStats(result.pages)
      pingUseCount()
      const pdfjs = await getPdfjs()
      if (token !== generation) return
      if (previewLoading) previewLoading.destroy()
      previewLoading = pdfjs.getDocument({
        data: result.bytes.slice(0),
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
        wasmUrl: '/pdfjs/wasm/',
      })
      previewDoc = await previewLoading.promise
      if (token !== generation) return
      if (currentPage > previewDoc.numPages) currentPage = previewDoc.numPages
      await buildPreview()
    } catch (error) {
      if (token === generation) notice(error.message || '合并失败，换几个文件试试')
    } finally {
      popBusy()
    }
  }
function exportStamp() {
    const now = new Date()
    const pad = (value) => String(value).padStart(2, '0')
    const day = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
    const minute = `${day}${pad(now.getHours())}${pad(now.getMinutes())}`
    let serial = 1
    try {
      const saved = JSON.parse(localStorage.getItem('fapiaobox-merge-serial') || 'null')
      if (saved && saved.day === day) serial = (Number(saved.n) || 0) + 1
      localStorage.setItem('fapiaobox-merge-serial', JSON.stringify({ day, n: serial }))
    } catch {
      exportStamp.fallback = (exportStamp.fallback || 0) + 1
      serial = exportStamp.fallback
    }
    return `${minute}_${String(serial).padStart(3, '0')}`
  }

  downloadBtn.addEventListener('click', () => {
    if (!previewUrl) return
    const link = document.createElement('a')
    link.href = previewUrl
    link.download = `发票匣子发票合并_${exportStamp()}.pdf`
    link.click()
  })
export const goPage = (delta) => {
    if (!previewDoc) return
    const target = Math.min(Math.max(1, currentPage + delta), previewDoc.numPages)
    if (previewMode === 'page') renderSinglePage(target)
    else scrollToPage(target)
  }
prevPage.addEventListener('click', () => goPage(-1))
nextPage.addEventListener('click', () => goPage(1))
stageBody.addEventListener('scroll', trackScroll, { passive: true })
export const setPreviewMode = (mode) => {
    if (mode === previewMode) return
    previewMode = mode
    modeScroll.setAttribute('aria-pressed', String(mode === 'scroll'))
    modePage.setAttribute('aria-pressed', String(mode === 'page'))
    stageBody.dataset.mode = mode
    buildPreview()
  }
modeScroll.addEventListener('click', () => setPreviewMode('scroll'))
modePage.addEventListener('click', () => setPreviewMode('page'))
export const setZoom = (index) => {
    zoomIndex = Math.min(ZOOMS.length - 1, Math.max(0, index))
    zoomValue.textContent = zoomIndex === 1 ? '适合' : `${Math.round(ZOOMS[zoomIndex] * 100)}%`
    if (previewDoc) buildPreview()
  }
document.getElementById('zoomOut').addEventListener('click', () => setZoom(zoomIndex - 1))
document.getElementById('zoomIn').addEventListener('click', () => setZoom(zoomIndex + 1))
export let resizeTimer = 0
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
      if (previewDoc) buildPreview()
    }, 180)
  })