import { clamp01 } from './util.js'
import { getPdfjs } from './engines.js'
import { ofdPdf } from './ofd.js'
import { decodeImage } from './image.js'
import { schedule } from './preview.js'
import { renderList } from './files.js'

export const cropDialog = document.getElementById('cropDialog')

export const cropStage = document.getElementById('cropStage')

export const cropCanvas = document.getElementById('cropCanvas')

export const cropBox = document.getElementById('cropBox')
export const cropMask = document.getElementById('cropMask')
const maskTop = cropMask.querySelector('.m-top')
const maskRight = cropMask.querySelector('.m-right')
const maskBottom = cropMask.querySelector('.m-bottom')
const maskLeft = cropMask.querySelector('.m-left')

export const cropState = document.getElementById('cropState')


export const cropPageNoEl = document.getElementById('cropPageNo')

export const cropSaveBtn = document.getElementById('cropSave')
export const cropPager = document.getElementById('cropPager')



export const cropPrev = document.getElementById('cropPrev')

export const cropNext = document.getElementById('cropNext')

export let cropItem = null

export let cropPageIndex = 0

export let cropDoc = null

export let cropViewport = null

export let cropFrac = {}

export let cropDirty = new Set()

export let cropDrag = null

export let cropLoadingToken = 0

export function isFullPage(frac) {
    return frac.x0 <= 0.002 && frac.y0 <= 0.002 && frac.x1 >= 0.998 && frac.y1 >= 0.998
  }

export function stagePoint(event) {
    const rect = cropCanvas.getBoundingClientRect()
    return {
      x: clamp01((event.clientX - rect.left) / Math.max(1, rect.width)),
      y: clamp01((event.clientY - rect.top) / Math.max(1, rect.height)),
    }
  }

export function drawCropBox(frac) {
    const stageRect = cropStage.getBoundingClientRect()
    const rect = cropCanvas.getBoundingClientRect()
    const x = rect.left - stageRect.left + frac.x0 * rect.width
    const y = rect.top - stageRect.top + frac.y0 * rect.height
    const width = Math.max(1, (frac.x1 - frac.x0) * rect.width)
    const height = Math.max(1, (frac.y1 - frac.y0) * rect.height)
    cropBox.style.left = `${x}px`
    cropBox.style.top = `${y}px`
    cropBox.style.width = `${width}px`
    cropBox.style.height = `${height}px`
    cropBox.hidden = false
  }

  /** 纸面以外（四周留白区域）做磨砂；纸面本身保持清晰 */
  function updateFrost() {
    if (cropCanvas.width < 10) {
      cropMask.hidden = true
      return
    }
    const stageRect = cropStage.getBoundingClientRect()
    const rect = cropCanvas.getBoundingClientRect()
    const stageW = cropStage.clientWidth
    const stageH = cropStage.clientHeight
    const left = Math.max(0, Math.round(rect.left - stageRect.left))
    const top = Math.max(0, Math.round(rect.top - stageRect.top))
    const width = Math.round(rect.width)
    const height = Math.round(rect.height)
    maskTop.style.cssText = `left:0;top:0;width:${stageW}px;height:${top}px`
    maskBottom.style.cssText = `left:0;top:${top + height}px;width:${stageW}px;height:${Math.max(0, stageH - top - height)}px`
    maskLeft.style.cssText = `left:0;top:${top}px;width:${left}px;height:${height}px`
    maskRight.style.cssText = `left:${left + width}px;top:${top}px;width:${Math.max(0, stageW - left - width)}px;height:${height}px`
    cropMask.hidden = false
  }

  function hideCropBox() {
    cropBox.hidden = true
  }

export function enableCropSave() {
    cropSaveBtn.disabled = !(cropDirty.size || cropFrac[cropPageIndex])
  }

export function boxToFrac(box) {
    const viewport = cropViewport
    if (!viewport) return null
    const a = viewport.convertToViewportPoint(box.left, box.top)
    const b = viewport.convertToViewportPoint(box.right, box.bottom)
    const x0 = Math.min(a[0], b[0]) / viewport.width
    const y0 = Math.min(a[1], b[1]) / viewport.height
    const x1 = Math.max(a[0], b[0]) / viewport.width
    const y1 = Math.max(a[1], b[1]) / viewport.height
    return { x0: clamp01(x0), y0: clamp01(y0), x1: clamp01(x1), y1: clamp01(y1) }
  }

export function defaultCropFrac() {
    const width = cropCanvas.width
    const height = cropCanvas.height
    if (!width || !height) return null
    let data
    try {
      data = cropCanvas.getContext('2d').getImageData(0, 0, width, height).data
    } catch {
      return null
    }
    const dark = (i) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2] < 243
    const rows = new Uint32Array(height)
    for (let y = 0; y < height; y += 1) {
      const base = y * width * 4
      let count = 0
      for (let x = 0; x < width; x += 1) if (dark(base + x * 4)) count += 1
      rows[y] = count
    }
    const minInk = Math.max(2, Math.round(width * 0.002))
    const gap = Math.max(3, Math.round(height * 0.026))
    const runs = []
    let start = -1
    let blank = 0
    for (let y = 0; y < height; y += 1) {
      if (rows[y] >= minInk) {
        if (start < 0) start = y
        blank = 0
      } else if (start >= 0) {
        blank += 1
        if (blank >= gap) {
          runs.push([start, y - blank])
          start = -1
        }
      }
    }
    if (start >= 0) runs.push([start, height - 1])
    if (!runs.length) return { x0: 0.06, y0: 0.06, x1: 0.94, y1: 0.94 }

    let best = runs[0]
    let bestScore = -1
    for (const [from, to] of runs) {
      let ink = 0
      for (let y = from; y <= to; y += 1) ink += rows[y]
      const score = (to - from + 1) * Math.sqrt(ink)
      if (score > bestScore) {
        bestScore = score
        best = [from, to]
      }
    }
    const [rowA, rowB] = best
    let minX = width
    let maxX = -1
    for (let y = rowA; y <= rowB; y += 1) {
      const base = y * width * 4
      for (let x = 0; x < width; x += 1) {
        const i = base + x * 4
        if (dark(i)) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
        }
      }
    }
    if (maxX < 0) return null
    const padX = Math.max(2, Math.round(width * 0.008))
    const padY = Math.max(2, Math.round(height * 0.008))
    return {
      x0: clamp01((minX - padX) / width),
      y0: clamp01((rowA - padY) / height),
      x1: clamp01((maxX + 1 + padX) / width),
      y1: clamp01((rowB + 1 + padY) / height),
    }
  }

  export async function renderCropPage(index) {
    const item = cropItem
    const stageStyle = getComputedStyle(cropStage)
    const availW = Math.max(160, cropStage.clientWidth - parseFloat(stageStyle.paddingLeft) - parseFloat(stageStyle.paddingRight))
    const availH = Math.max(160, cropStage.clientHeight - parseFloat(stageStyle.paddingTop) - parseFloat(stageStyle.paddingBottom))
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const ctx = cropCanvas.getContext('2d')

    if (item.kind === 'image') {
      const bitmap = await decodeImage(item.file)
      const fit = Math.min(1, availW / bitmap.width, availH / bitmap.height)
      cropCanvas.width = Math.round(bitmap.width * fit * dpr)
      cropCanvas.height = Math.round(bitmap.height * fit * dpr)
      cropCanvas.style.width = `${Math.round(bitmap.width * fit)}px`
      cropCanvas.style.height = `${Math.round(bitmap.height * fit)}px`
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, cropCanvas.width, cropCanvas.height)
      ctx.drawImage(bitmap, 0, 0, cropCanvas.width, cropCanvas.height)
      bitmap.close?.()
      cropViewport = null
      updateFrost()
      return
    }

    if (!cropDoc) {
      const bytes = item.kind === 'ofd' ? await ofdPdf(item) : new Uint8Array(await item.file.arrayBuffer())
      const pdfjs = await getPdfjs()
      cropDoc = await pdfjs.getDocument({
        data: bytes.slice(0),
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
        wasmUrl: '/pdfjs/wasm/',
      }).promise
    }
    const page = await cropDoc.getPage(index + 1)
    const base = page.getViewport({ scale: 1 })
    const fit = Math.min(availW / base.width, availH / base.height)
    cropViewport = page.getViewport({ scale: fit * dpr })
    cropCanvas.width = Math.round(cropViewport.width)
    cropCanvas.height = Math.round(cropViewport.height)
    cropCanvas.style.width = `${Math.round(base.width * fit)}px`
    cropCanvas.style.height = `${Math.round(base.height * fit)}px`
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, cropCanvas.width, cropCanvas.height)
    await page.render({ canvasContext: ctx, viewport: cropViewport }).promise
    updateFrost()
  }

export async function loadCropPage(index) {
    const item = cropItem
    if (!item) return
    const token = ++cropLoadingToken
    cropPageIndex = Math.min(item.pages - 1, Math.max(0, index))
    cropPageNoEl.textContent = `${cropPageIndex + 1} / ${item.pages}`
    cropPrev.disabled = cropPageIndex === 0
    cropNext.disabled = cropPageIndex === item.pages - 1
    cropState.hidden = false
    cropState.textContent = '正在载入…'
    hideCropBox()
    cropSaveBtn.disabled = true
    try {
      await renderCropPage(cropPageIndex)
      if (token !== cropLoadingToken) return
      cropState.hidden = true
      let frac = cropFrac[cropPageIndex]
      if (!frac) {
        const saved = item.crops?.[cropPageIndex]
        if (saved?.frac) frac = saved.frac
        else if (saved?.box) frac = boxToFrac(saved.box)
      }
      if (!frac) {
        const suggestion = defaultCropFrac()
        if (suggestion && !isFullPage(suggestion)) frac = suggestion
      }
      if (frac && frac.x1 - frac.x0 > 0.01 && frac.y1 - frac.y0 > 0.01) {
        cropFrac[cropPageIndex] = frac
        drawCropBox(frac)
      }
      enableCropSave()
    } catch {
      if (token !== cropLoadingToken) return
      cropState.hidden = false
      cropState.textContent = '这一页打不开，不能裁剪'
    }
  }

export async function openCrop(item) {
    if (!item) return
    cropItem = item
    cropPageIndex = 0
    cropFrac = {}
    cropDirty = new Set()
    cropViewport = null
    cropDoc = null
    cropPageNoEl.textContent = `1 / ${item.pages}`
    cropPager.hidden = item.pages < 2
    hideCropBox()
    cropMask.hidden = true
    cropState.hidden = false
    cropState.textContent = '正在载入…'
    cropSaveBtn.disabled = true
    if (typeof cropDialog.showModal === 'function') {
      if (!cropDialog.open) cropDialog.showModal()
    } else cropDialog.setAttribute('open', '')
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await loadCropPage(0)
  }

export function closeCrop() {
    cropItem = null
    cropDrag = null
    cropFrac = {}
    cropDirty = new Set()
    cropViewport = null
    cropBox.hidden = true
    try {
      cropDoc?.destroy()
    } catch {
      /* 文档销毁失败不影响下一次打开 */
    }
    cropDoc = null
    if (cropDialog.open) cropDialog.close()
  }

export async function fracToBox(index, frac) {
    if (!cropDoc) return null
    const page = await cropDoc.getPage(index + 1)
    const base = page.getViewport({ scale: 1 })
    const a = base.convertToPdfPoint(frac.x0 * base.width, frac.y0 * base.height)
    const b = base.convertToPdfPoint(frac.x1 * base.width, frac.y1 * base.height)
    return {
      left: Math.min(a[0], b[0]),
      bottom: Math.min(a[1], b[1]),
      right: Math.max(a[0], b[0]),
      top: Math.max(a[1], b[1]),
    }
  }

export async function saveCrop() {
    const item = cropItem
    if (!item) return
    // 确认=保存动过的页；没动过就保存当前页的默认框
    const pages = cropDirty.size ? [...cropDirty] : cropFrac[cropPageIndex] ? [cropPageIndex] : []
    if (!pages.length) {
      closeCrop()
      return
    }
    cropSaveBtn.disabled = true
    const next = { ...(item.crops || {}) }
    for (const index of pages) {
      const frac = cropFrac[index]
      if (!frac || isFullPage(frac)) {
        delete next[index]
        continue
      }
      if (item.kind === 'image') {
        next[index] = { frac: { ...frac } }
        continue
      }
      try {
        const box = await fracToBox(index, frac)
        if (box) next[index] = { box }
      } catch {
        /* 单页换算失败就保留原状 */
      }
    }
    item.crops = Object.keys(next).length ? next : null
    closeCrop()
    renderList()
    schedule()
  }

cropStage.addEventListener('pointerdown', (event) => {
    if (!cropItem || !cropState.hidden || event.button !== 0) return
    const handle = event.target.closest?.('[data-h]')
    const inside = cropBox.contains(event.target)
    if (!handle && !inside && event.target !== cropCanvas) return
    event.preventDefault()
    const point = stagePoint(event)
    const mode = handle ? handle.dataset.h : inside ? 'move' : 'new'
    const base = mode === 'new' ? { x0: point.x, y0: point.y, x1: point.x, y1: point.y } : { ...cropFrac[cropPageIndex] }
    if (mode === 'new') {
      cropFrac[cropPageIndex] = base
      cropDirty.add(cropPageIndex)
    }
    cropDrag = { mode, sx: point.x, sy: point.y, base }
    cropStage.setPointerCapture?.(event.pointerId)
    drawCropBox(base)
  })

cropStage.addEventListener('pointermove', (event) => {
    if (!cropDrag) return
    const point = stagePoint(event)
    const dx = point.x - cropDrag.sx
    const dy = point.y - cropDrag.sy
    const base = cropDrag.base
    let next
    if (cropDrag.mode === 'new') {
      next = {
        x0: Math.min(cropDrag.sx, point.x),
        y0: Math.min(cropDrag.sy, point.y),
        x1: Math.max(cropDrag.sx, point.x),
        y1: Math.max(cropDrag.sy, point.y),
      }
    } else if (cropDrag.mode === 'move') {
      const width = base.x1 - base.x0
      const height = base.y1 - base.y0
      const x0 = Math.min(1 - width, Math.max(0, base.x0 + dx))
      const y0 = Math.min(1 - height, Math.max(0, base.y0 + dy))
      next = { x0, y0, x1: x0 + width, y1: y0 + height }
    } else {
      next = { ...base }
      if (cropDrag.mode.includes('w')) next.x0 = clamp01(base.x0 + dx)
      if (cropDrag.mode.includes('e')) next.x1 = clamp01(base.x1 + dx)
      if (cropDrag.mode.includes('n')) next.y0 = clamp01(base.y0 + dy)
      if (cropDrag.mode.includes('s')) next.y1 = clamp01(base.y1 + dy)
      if (next.x1 - next.x0 < 0.03) {
        if (cropDrag.mode.includes('w')) next.x0 = next.x1 - 0.03
        else next.x1 = next.x0 + 0.03
      }
      if (next.y1 - next.y0 < 0.03) {
        if (cropDrag.mode.includes('n')) next.y0 = next.y1 - 0.03
        else next.y1 = next.y0 + 0.03
      }
    }
    cropFrac[cropPageIndex] = next
    cropDirty.add(cropPageIndex)
    drawCropBox(next)
    enableCropSave()
  })

export const endCropDrag = () => {
    if (!cropDrag) return
    const frac = cropFrac[cropPageIndex]
    cropDrag = null
    if (frac && (frac.x1 - frac.x0 < 0.03 || frac.y1 - frac.y0 < 0.03)) {
      delete cropFrac[cropPageIndex]
      cropDirty.add(cropPageIndex)
      hideCropBox()
    }
    enableCropSave()
  }

cropStage.addEventListener('pointerup', endCropDrag)

cropStage.addEventListener('pointercancel', endCropDrag)

cropPrev.addEventListener('click', () => void loadCropPage(cropPageIndex - 1))

cropNext.addEventListener('click', () => void loadCropPage(cropPageIndex + 1))


cropSaveBtn.addEventListener('click', () => void saveCrop())
document.getElementById('cropCancel').addEventListener('click', closeCrop)

cropDialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    closeCrop()
  })

let cropResizeTimer = 0
window.addEventListener('resize', () => {
    if (!cropItem) return
    clearTimeout(cropResizeTimer)
    cropResizeTimer = setTimeout(() => {
      if (cropItem) void loadCropPage(cropPageIndex)
    }, 220)
  })
