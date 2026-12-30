import { THUMB_WIDTH } from './constants.js'
import { items } from './state.js'
import { fileList } from './dom.js'
import { getPdfjs } from './engines.js'
import { renderOfdThumb } from './ofd.js'

export const thumbCache = new Map()

export const imageUrls = new Map()

export const thumbQueue = []

export let thumbActive = 0

export function thumbSrc(item) {
    if (item.kind === 'image') {
      if (!imageUrls.has(item.id)) imageUrls.set(item.id, URL.createObjectURL(item.file))
      return imageUrls.get(item.id)
    }
    return thumbCache.get(item.id) || ''
  }

export function queueThumbnails() {
    for (const item of items) {
      if (item.kind === 'image') continue
      if (thumbCache.has(item.id)) continue
      if (thumbQueue.some((queued) => queued.id === item.id)) continue
      thumbQueue.push(item)
    }
    pumpThumbnails()
  }

export async function pumpThumbnails() {
    while (thumbActive < 2 && thumbQueue.length) {
      const item = thumbQueue.shift()
      thumbActive += 1
      try {
        if (item.kind === 'ofd') {
          thumbCache.set(item.id, await renderOfdThumb(item))
        } else {
          const data = new Uint8Array(await item.file.arrayBuffer())
          const pdfjs = await getPdfjs()
          const loading = pdfjs.getDocument({
            data,
            cMapUrl: '/pdfjs/cmaps/',
            cMapPacked: true,
            standardFontDataUrl: '/pdfjs/standard_fonts/',
            wasmUrl: '/pdfjs/wasm/',
          })
          const doc = await loading.promise
          const page = await doc.getPage(1)
          const base = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: THUMB_WIDTH / base.width })
          const canvas = document.createElement('canvas')
          canvas.width = Math.floor(viewport.width)
          canvas.height = Math.floor(viewport.height)
          await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
          thumbCache.set(item.id, canvas.toDataURL('image/jpeg', 0.85))
          loading.destroy()
        }
        paintThumb(item.id)
      } catch (error) {
        console.error('[merge] thumbnail render failed', item.file?.name, error)
      }
      thumbActive -= 1
      pumpThumbnails()
    }
  }

export function paintThumb(id) {
    const slot = fileList.querySelector(`[data-thumb="${id}"]`)
    const item = items.find((entry) => entry.id === id)
    if (!slot || !item) return
    const src = thumbSrc(item)
    if (src) slot.innerHTML = `<img src="${src}" alt="" draggable="false" />`
  }
