import { MAX_FILES, MAX_BYTES } from './constants.js'
import { items, nextSeq } from './state.js'
import { pushBusy, popBusy, fileList, dupDialog, dupList, notice, updateStats } from './dom.js'
import { fmtSize, cropsOf } from './util.js'
import { getPdfLib } from './engines.js'
import { fileHash, pdfMeta } from './invoice.js'
import { ofdPdfCache, getOfdEngine, ofdError, openOfd, ofdMeta } from './ofd.js'
import { thumbCache, imageUrls, thumbSrc, queueThumbnails } from './thumbs.js'
import { decodeImage } from './image.js'
import { clearPreview, schedule } from './preview.js'

export let dragId = null

export function findDuplicate(item) {
    return items.find((other) =>
      (item.hash && other.hash === item.hash) ||
      (item.invoiceKey && other.invoiceKey === item.invoiceKey))
  }

export function showDuplicates(messages) {
    dupList.replaceChildren(...messages.map((text) => {
      const li = document.createElement('li')
      li.textContent = text
      return li
    }))
    if (typeof dupDialog.showModal === 'function') {
      if (!dupDialog.open) dupDialog.showModal()
    } else {
      notice(messages.join('；'))
    }
  }

export let flashTimer = 0

export function flashItems(ids) {
    clearTimeout(flashTimer)
    for (const id of ids) {
      const row = fileList.querySelector(`[data-id="${id}"]`)
      if (!row) continue
      row.classList.add('is-dup')
      row.scrollIntoView({ block: 'nearest' })
    }
    flashTimer = setTimeout(() => {
      for (const row of fileList.querySelectorAll('.is-dup')) row.classList.remove('is-dup')
    }, 2000)
  }

async function openCropLazy(item) {
  const { openCrop } = await import('./crop.js')
  await openCrop(item)
}

export function renderList() {
    fileList.innerHTML = ''
    items.forEach((item, index) => {
      const src = thumbSrc(item)
      const li = document.createElement('li')
      li.className = 'file-row'
      li.draggable = true
      li.dataset.id = String(item.id)
      li.innerHTML = `
        <span class="file-thumb" data-thumb="${item.id}">${src ? `<img src="${src}" alt="" draggable="false" />` : ''}</span>
        <span class="file-main">
          <strong title="${item.name}">${item.name}</strong>
          <span>${item.type ? `<em class="file-type">${item.type.label}</em>` : ''}${item.kind === 'image' ? '图片' : `${item.pages} 页`} · ${fmtSize(item.file.size)}${cropsOf(item) ? ` · 已裁 ${cropsOf(item)} 页` : ''}</span>
        </span>
        <span class="file-tools">
          <button type="button" data-act="crop" aria-label="裁剪" title="裁剪">裁</button>
          <button type="button" data-act="up" aria-label="上移" ${index === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" data-act="down" aria-label="下移" ${index === items.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" data-act="del" aria-label="移除">✕</button>
        </span>`
      li.querySelector('[data-act="crop"]').addEventListener('click', () => void openCropLazy(item))
      li.querySelector('[data-act="up"]').addEventListener('click', () => move(index, -1))
      li.querySelector('[data-act="down"]').addEventListener('click', () => move(index, 1))
      li.querySelector('[data-act="del"]').addEventListener('click', () => remove(index))
      fileList.append(li)
    })
    queueThumbnails()
    updateStats()
  }

export function move(index, delta) {
    const next = index + delta
    if (next < 0 || next >= items.length) return
    const [item] = items.splice(index, 1)
    items.splice(next, 0, item)
    renderList()
    schedule()
  }

export function remove(index) {
    const [item] = items.splice(index, 1)
    if (item) {
      const url = imageUrls.get(item.id)
      if (url) {
        URL.revokeObjectURL(url)
        imageUrls.delete(item.id)
      }
      thumbCache.delete(item.id)
      ofdPdfCache.delete(item.id)
    }
    renderList()
    if (!items.length) {
      clearPreview()
      notice('')
      return
    }
    schedule()
  }

export const naturalCompare = (a, b) => a.localeCompare(b, 'zh-CN', { numeric: true, sensitivity: 'base' })

export async function addFiles(files) {
    const incoming = [...files].sort((a, b) => naturalCompare(a.name, b.name))
    if (!incoming.length) return
    let added = 0
    const problems = []
    const skipped = []
    const duplicateIds = []
    pushBusy('正在解析发票…')

    try {
      for (const file of incoming) {
        if (items.length >= MAX_FILES) {
          problems.push(`最多 ${MAX_FILES} 个文件`)
          break
        }
        if (file.size > MAX_BYTES) {
          problems.push(`${file.name} 超过 30 MB`)
          continue
        }
        try {
          const item = await inspect(file)
          const same = findDuplicate(item)
          if (same) {
            skipped.push(item.hash && same.hash === item.hash
              ? `「${file.name}」已经在列表里，已跳过`
              : `「${file.name}」和「${same.name}」是同一张发票（${item.invoiceKey}），已跳过`)
            duplicateIds.push(same.id)
            continue
          }
          items.push(item)
          added += 1
        } catch (error) {
          problems.push(`${file.name}：${error.message}`)
        }
      }

      renderList()
      if (duplicateIds.length) flashItems([...new Set(duplicateIds)])
      if (skipped.length) showDuplicates(skipped)
      notice(problems.join('；'))
      if (added) schedule()
    } finally {
      popBusy()
    }
  }

export async function inspect(file) {
    const name = file.name
    if (file.type === 'application/pdf' || /\.pdf$/i.test(name)) {
      const bytes = await file.arrayBuffer()
      const { PDFDocument } = await getPdfLib()
      let doc
      try {
        doc = await PDFDocument.load(bytes, { updateMetadata: false })
      } catch {
        throw new Error('PDF 打不开，可能加了密码')
      }
      if (!doc.getPageCount()) throw new Error('PDF 没有页面')
      const meta = await pdfMeta(bytes)
      return {
        id: nextSeq(),
        file,
        name,
        kind: 'pdf',
        pages: doc.getPageCount(),
        hash: await fileHash(bytes),
        invoiceKey: meta.invoiceKey,
        invoices: meta.invoices,
        types: meta.types,
        type: meta.types.find(Boolean) ?? null,
      }
    }
    if (/\.ofd$/i.test(name)) {
      let info
      try {
        const engine = await getOfdEngine()
        info = await openOfd(engine, file)
      } catch (error) {
        throw ofdError(error)
      }
      if (!info.pages?.length) throw new Error('OFD 没有页面')
      const item = { id: nextSeq(), file, name, kind: 'ofd', pages: info.pages.length }
      item.hash = await fileHash(await file.arrayBuffer())
      const meta = await ofdMeta(item)
      item.invoiceKey = meta.invoiceKey
      item.invoices = meta.invoices
      item.types = meta.types
      item.type = meta.types.find(Boolean) ?? null
      return item
    }
    if (file.type.startsWith('image/')) {
      const bytes = await file.arrayBuffer()
      const bitmap = await decodeImage(file)
      bitmap.close?.()
      return { id: nextSeq(), file, name, kind: 'image', pages: 1, hash: await fileHash(bytes), invoices: [] }
    }
    throw new Error('只支持 PDF、OFD 和图片')
  }

export const clearMarks = () =>
    fileList.querySelectorAll('.drop-before, .drop-after').forEach((el) => el.classList.remove('drop-before', 'drop-after'))

fileList.addEventListener('dragstart', (event) => {
    const row = event.target.closest('.file-row')
    if (!row) return
    dragId = Number(row.dataset.id)
    row.classList.add('is-dragging')
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(dragId))
  })

fileList.addEventListener('dragend', () => {
    fileList.querySelector('.is-dragging')?.classList.remove('is-dragging')
    clearMarks()
    dragId = null
  })

fileList.addEventListener('dragover', (event) => {
    if (dragId == null) return
    event.preventDefault()
    const row = event.target.closest('.file-row')
    clearMarks()
    if (!row) return
    const rect = row.getBoundingClientRect()
    row.classList.add(event.clientY < rect.top + rect.height / 2 ? 'drop-before' : 'drop-after')
  })

fileList.addEventListener('drop', (event) => {
    if (dragId == null) return
    event.preventDefault()
    const row = event.target.closest('.file-row')
    const from = items.findIndex((item) => item.id === dragId)
    let target = items.length
    if (row) {
      const rect = row.getBoundingClientRect()
      const over = items.findIndex((item) => item.id === Number(row.dataset.id))
      target = event.clientY < rect.top + rect.height / 2 ? over : over + 1
    }
    if (from >= 0) {
      const [moved] = items.splice(from, 1)
      if (target > from) target -= 1
      items.splice(target, 0, moved)
      renderList()
      schedule()
    }
    dragId = null
    clearMarks()
  })
