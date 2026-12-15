/** XML 发票阅读器：文件入口、列表、三视图、导出 */

import { XML_ACCEPT, XML_LIMITS } from './constants.js'
import { parseInvoiceXml } from './parse.js'
import { toCents } from './validate.js'
import { renderFace } from './face.js'
import { renderRaw } from './raw.js'
import { downloadBlob, todayStamp } from './download.js'
import { state, nextId, validEntries, selectedEntry } from './state.js'

const ZOOMS = [0.75, 1, 1.25, 1.5, 2]

const $ = (id) => document.getElementById(id)

const fileList = $('fileList')
if (!fileList) {
  // 页面还没接入时不影响其它页面
} else {
  const fileInput = $('fileInput')
  const addBtn = $('addBtn')
  const emptyAdd = $('emptyAdd')
  const clearBtn = $('clearBtn')
  const errorRetry = $('errorRetry')
  const downloadPdf = $('downloadPdf')
  const downloadCurrent = $('downloadCurrent')
  const downloadImage = $('downloadImage')
  const exportXlsx = $('exportXlsx')
  const statCount = $('statCount')
  const statTotal = $('statTotal')
  const statPending = $('statPending')
  const stageTitle = $('stageTitle')
  const stageHint = $('stageHint')
  const stageBody = $('stageBody')
  const emptyView = $('empty')
  const errorView = $('errorView')
  const errorMessage = $('errorMessage')
  const faceView = $('faceView')
  const faceScaler = $('faceScaler')
  const faceSheet = $('faceSheet')
  const rawView = $('rawView')
  const tabs = Array.from(document.querySelectorAll('[data-view]'))
  const zoomBar = $('zoomBar')
  const zoomOut = $('zoomOut')
  const zoomIn = $('zoomIn')
  const zoomValue = $('zoomValue')
  const notice = $('notice')
  const busy = $('busy')
  const busyText = $('busyText')
  const guideBtn = $('guideBtn')
  const guideDialog = $('guideDialog')
  const guideClose = $('guideClose')
  const dupDialog = $('dupDialog')
  const dupList = $('dupList')
  const listEmpty = $('listEmpty')
  const listHint = $('listHint')
  const appbody = document.querySelector('.appbody')

  let busyState = false
  let noticeTimer = 0
  let zoomFrame = 0
  let lastRenderKey = ''

  function moneyText(cents) {
    const sign = cents < 0 ? '-' : ''
    return `${sign}${(Math.abs(cents) / 100).toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`
  }

  function invoiceTotal(invoice) {
    return toCents(invoice.totals.total) || 0
  }

  function pendingCount() {
    return validEntries().filter((entry) => entry.invoice.checks.status !== 'ok').length
  }

  function showNotice(text, duration = 4200) {
    clearTimeout(noticeTimer)
    notice.textContent = text
    notice.hidden = false
    noticeTimer = setTimeout(() => {
      notice.hidden = true
    }, duration)
  }

  function setBusy(on, text = '正在生成…') {
    busyState = on
    busy.hidden = !on
    busyText.textContent = text
    renderActions()
  }

  function renderStats() {
    const valid = validEntries()
    const total = valid.reduce((sum, entry) => sum + invoiceTotal(entry.invoice), 0)
    const pending = pendingCount()

    statCount.textContent = String(valid.length)
    statTotal.textContent = `¥${moneyText(total)}`
    statPending.textContent = String(pending)
    statPending.parentElement.classList.toggle('has-warn', pending > 0)
  }

  function renderActions() {
    const valid = validEntries()
    const current = selectedEntry()
    const canCurrent = Boolean(current?.invoice)

    downloadPdf.textContent = valid.length > 1 ? '合并下载 PDF' : '下载 PDF'
    downloadPdf.disabled = valid.length === 0 || busyState
    downloadCurrent.hidden = valid.length <= 1
    downloadCurrent.disabled = !canCurrent || busyState
    downloadImage.hidden = valid.length === 0
    downloadImage.textContent = valid.length > 1 ? '下载当前发票图片' : '下载图片'
    downloadImage.disabled = !canCurrent || busyState
    exportXlsx.disabled = valid.length === 0 || busyState
    clearBtn.disabled = state.entries.length === 0 || busyState
  }

  function shortError(error) {
    const labels = {
      malformed: '格式错误',
      'unsupported-format': '不是数电票 XML',
      'unsupported-legacy-vat': '旧版增值税 XML',
      doctype: '已被安全拦截',
      'file-too-large': '文件太大',
      empty: '空文件',
      'too-many-nodes': '内容过多',
    }
    return labels[error?.code] || '解析失败'
  }

  function statusBadge(invoice) {
    if (invoice.checks.status === 'mismatch') return ['有差异', 'is-bad']
    if (invoice.checks.status === 'incomplete') return ['缺字段', 'is-warn']
    return null
  }

  function renderList() {
    fileList.replaceChildren()
    fileList.hidden = state.entries.length === 0
    listEmpty.hidden = state.entries.length > 0
    listHint.hidden = state.entries.length <= 1

    for (const entry of state.entries) {
      const row = document.createElement('li')
      row.className = 'xml-row'
      row.dataset.id = String(entry.id)
      if (entry.id === state.selectedId) row.classList.add('is-active')

      const main = document.createElement('button')
      main.type = 'button'
      main.className = 'xml-row-main'
      main.title = entry.fileName

      const name = document.createElement('span')
      name.className = 'xml-row-name'

      const meta = document.createElement('span')
      meta.className = 'xml-row-meta'

      if (entry.invoice) {
        const invoice = entry.invoice
        name.textContent = invoice.seller.name || entry.fileName
        const tail = invoice.invoiceNo ? invoice.invoiceNo.slice(-4) : ''
        const shortType = {
          digital_special: '专票',
          railway: '铁路',
          flight_itinerary: '航空',
          toll: '通行费',
        }[invoice.type.code] || ''
        meta.textContent = [tail ? `尾号 ${tail}` : '', `¥${moneyText(invoiceTotal(invoice))}`, shortType].filter(Boolean).join(' · ')
        main.setAttribute('aria-current', entry.id === state.selectedId ? 'true' : 'false')
      } else {
        name.textContent = entry.fileName
        meta.textContent = entry.error?.message || '解析失败'
        main.disabled = false
      }

      main.append(name, meta)

      const badges = document.createElement('span')
      badges.className = 'xml-row-badges'
      if (entry.invoice?.type.red) {
        const red = document.createElement('span')
        red.className = 'row-badge is-red'
        red.textContent = '红字'
        badges.append(red)
      }
      const status = entry.invoice ? statusBadge(entry.invoice) : ['解析失败', 'is-bad']
      if (status) {
        const badge = document.createElement('span')
        badge.className = `row-badge ${status[1]}`
        badge.textContent = status[0]
        badges.append(badge)
      }

      const remove = document.createElement('button')
      remove.type = 'button'
      remove.className = 'xml-row-remove'
      remove.dataset.remove = String(entry.id)
      remove.setAttribute('aria-label', `移除 ${entry.fileName}`)
      remove.textContent = '×'

      main.addEventListener('click', () => selectEntry(entry.id))
      remove.addEventListener('click', (event) => {
        event.stopPropagation()
        removeEntry(entry.id)
      })

      row.append(main, badges, remove)
      fileList.append(row)
    }
  }

  function setTabsEnabled(enabled) {
    for (const tab of tabs) {
      tab.disabled = !enabled
      tab.closest('.stage-tools')?.classList.toggle('is-disabled', !enabled)
    }
    zoomBar.hidden = !enabled || state.view !== 'face'
  }

  function resetViews() {
    emptyView.hidden = true
    errorView.hidden = true
    faceView.hidden = true
    rawView.hidden = true
  }

  function showError(error) {
    resetViews()
    errorView.hidden = false
    errorMessage.textContent = error?.message || '无法解析这个文件。'
  }

  function setView(view, rebuild = false) {
    if (!['face', 'raw'].includes(view)) return
    state.view = view
    for (const tab of tabs) {
      const active = tab.dataset.view === view
      tab.setAttribute('aria-selected', active ? 'true' : 'false')
      tab.tabIndex = active ? 0 : -1
    }
    zoomBar.hidden = view !== 'face'
    if (rebuild) lastRenderKey = ''
    renderStage(true)
  }

  function renderStage(force = false) {
    const entry = selectedEntry()
    stageBody.dataset.mode = state.view

    if (!entry) {
      stageBody.dataset.mode = 'empty'
      resetViews()
      emptyView.hidden = false
      stageTitle.textContent = '等待添加 XML 文件'
      stageHint.textContent = '添加后自动显示票面'
      setTabsEnabled(false)
      lastRenderKey = ''
      return
    }

    if (!entry.invoice) {
      stageBody.dataset.mode = 'error'
      resetViews()
      showError(entry.error)
      stageTitle.textContent = entry.fileName
      stageHint.textContent = shortError(entry.error)
      setTabsEnabled(false)
      lastRenderKey = ''
      return
    }

    const invoice = entry.invoice
    resetViews()
    const key = `${entry.id}:${state.view}`
    const needsRender = force || key !== lastRenderKey
    stageTitle.textContent = invoice.invoiceNo || entry.fileName
    stageHint.textContent = [
      invoice.type.label,
      invoice.checks.status === 'mismatch'
        ? '金额有差异'
        : invoice.checks.status === 'incomplete'
          ? '字段缺失'
          : '',
    ].filter(Boolean).join(' · ')
    setTabsEnabled(true)

    if (state.view === 'face') {
      faceView.hidden = false
      if (needsRender) {
        faceSheet.replaceChildren(renderFace(invoice))
        stageBody.scrollTop = 0
      }
      requestAnimationFrame(applyZoom)
    } else {
      rawView.hidden = false
      if (needsRender) {
        rawView.replaceChildren(renderRaw(entry))
        stageBody.scrollTop = 0
      }
    }

    if (needsRender) lastRenderKey = key
  }

  function applyZoom() {
    if (state.view !== 'face' || !faceSheet.firstElementChild) return
    const sheet = faceSheet.firstElementChild
    const naturalWidth = sheet.offsetWidth
    const naturalHeight = sheet.offsetHeight
    if (!naturalWidth || !naturalHeight) return

    const availableWidth = Math.max(200, stageBody.clientWidth - 42)
    const availableHeight = Math.max(200, stageBody.clientHeight - 76)
    const fit = Math.min(1, availableWidth / naturalWidth, availableHeight / naturalHeight)
    const scale = fit * ZOOMS[state.zoomIndex]

    sheet.style.transform = `scale(${scale})`
    faceScaler.style.width = `${naturalWidth * scale}px`
    faceScaler.style.height = `${naturalHeight * scale}px`
    zoomValue.textContent = state.zoomIndex === 1 ? '适合' : `${Math.round(scale * 100)}%`
    zoomOut.disabled = state.zoomIndex <= 0
    zoomIn.disabled = state.zoomIndex >= ZOOMS.length - 1
  }

  function setZoom(delta) {
    state.zoomIndex = Math.min(ZOOMS.length - 1, Math.max(0, state.zoomIndex + delta))
    applyZoom()
  }

  function selectEntry(id) {
    if (state.selectedId === id) return
    state.selectedId = id
    lastRenderKey = ''
    renderList()
    renderActions()
    renderStage(true)
  }

  function selectFallback(removedIndex) {
    const entries = state.entries
    if (!entries.length) {
      state.selectedId = null
      return
    }
    const next = entries[Math.min(removedIndex, entries.length - 1)]
    state.selectedId = next.id
  }

  function removeEntry(id) {
    const index = state.entries.findIndex((entry) => entry.id === id)
    if (index < 0) return
    const wasSelected = state.selectedId === id
    state.entries.splice(index, 1)
    if (wasSelected) {
      selectFallback(index)
      lastRenderKey = ''
    }
    renderAll()
  }

  function renderAll() {
    renderStats()
    renderList()
    renderActions()
    renderStage()
  }

  function entryBytes(entry) {
    return entry.bytes?.length || 0
  }

  function totalBytes() {
    return state.entries.reduce((sum, entry) => sum + entryBytes(entry), 0)
  }

  function duplicateOf(invoice) {
    if (!invoice.invoiceNo) return null
    return state.entries.find((entry) => (
      entry.invoice
      && entry.invoice.invoiceNo === invoice.invoiceNo
      && entry.invoice.seller.taxNo === invoice.seller.taxNo
    )) || null
  }

  function isXmlFile(file) {
    return /\.xml$/i.test(file.name) || /(?:application|text)\/xml/i.test(file.type)
  }

  async function addFiles(fileListLike) {
    const files = Array.from(fileListLike || [])
    if (!files.length) return

    const rejected = []
    const duplicates = []
    let added = 0
    let firstNewId = null

    for (const file of files) {
      if (!isXmlFile(file)) {
        rejected.push(file.name)
        continue
      }
      if (state.entries.length >= XML_LIMITS.maxFiles) {
        showNotice(`一次最多 ${XML_LIMITS.maxFiles} 个文件。`, 5000)
        break
      }
      if (file.size > XML_LIMITS.maxFileBytes) {
        const entry = {
          id: nextId(),
          fileName: file.name,
          bytes: new Uint8Array(),
          text: '',
          encoding: '',
          invoice: null,
          error: {
            code: 'file-too-large',
            message: `单个 XML 不能超过 ${XML_LIMITS.maxFileBytes / 1024 / 1024}MB。`,
          },
        }
        state.entries.push(entry)
        firstNewId ||= entry.id
        added += 1
        continue
      }
      if (totalBytes() + file.size > XML_LIMITS.maxTotalBytes) {
        showNotice(`一次最多 ${XML_LIMITS.maxTotalBytes / 1024 / 1024}MB，后面的文件未添加。`, 5000)
        break
      }

      const bytes = new Uint8Array(await file.arrayBuffer())
      const result = parseInvoiceXml({ name: file.name, bytes })

      if (!result.ok) {
        const entry = {
          id: nextId(),
          fileName: file.name,
          bytes,
          text: '',
          encoding: '',
          invoice: null,
          error: result.error,
        }
        state.entries.push(entry)
        firstNewId ||= entry.id
        added += 1
        continue
      }

      const duplicate = duplicateOf(result.invoice)
      if (duplicate) {
        duplicates.push(file.name)
        continue
      }

      const entry = {
        id: nextId(),
        fileName: file.name,
        bytes,
        text: result.text,
        encoding: result.encoding,
        invoice: result.invoice,
        error: null,
      }
      state.entries.push(entry)
      firstNewId ||= entry.id
      added += 1
    }

    if (!state.selectedId && firstNewId) {
      state.selectedId = firstNewId
      lastRenderKey = ''
    }

    renderAll()

    if (duplicates.length) {
      dupList.replaceChildren()
      for (const name of duplicates) {
        const item = document.createElement('li')
        item.textContent = name
        dupList.append(item)
      }
      if (!dupDialog.open) dupDialog.showModal()
    }

    if (rejected.length) {
      showNotice(`只支持 .xml 文件：${rejected.join('、')}`, 5200)
    } else if (added && !duplicates.length) {
      showNotice(`已添加 ${added} 个文件。`, 2200)
    }
  }

  async function exportPdf(all) {
    const valid = validEntries()
    if (!valid.length) return
    const entries = all ? valid : [selectedEntry()].filter((entry) => entry?.invoice)
    if (!entries.length) {
      showNotice('先选择一张发票。', 3000)
      return
    }

    setBusy(true, '正在生成 PDF…')
    try {
      const { createInvoicePdf } = await import('./pdf.js')
      const result = await createInvoicePdf(entries.map((entry) => entry.invoice))
      const name = entries.length === 1
        ? `XML发票_${entries[0].invoice.invoiceNo || '未命名'}.pdf`
        : `XML发票合并_${todayStamp()}.pdf`
      downloadBlob(result.blob, name)

      if (result.warnings.length) {
        showNotice(
          `有 ${result.warnings.length} 个字符字体不支持，已在 PDF 中用「□」代替：${result.warnings.join(' ')}`,
          7000,
        )
      } else {
        showNotice('PDF 已生成。', 2600)
      }
    } catch (error) {
      console.error(error)
      showNotice(`PDF 生成失败：${error?.message || error}`, 7000)
    } finally {
      setBusy(false)
    }
  }

  async function exportImage() {
    const current = selectedEntry()
    if (!current?.invoice) {
      showNotice('先选择一张发票。', 3000)
      return
    }

    setBusy(true, '正在生成图片…')
    try {
      const { createInvoiceImage } = await import('./image.js')
      const result = await createInvoiceImage([current.invoice])
      downloadBlob(result.blob, `XML发票_${current.invoice.invoiceNo || '未命名'}.png`)
      if (result.warnings.length) {
        showNotice(
          `有 ${result.warnings.length} 个字符字体不支持，已在图片中用「□」代替：${result.warnings.join(' ')}`,
          7000,
        )
      } else {
        showNotice('图片已生成。', 2600)
      }
    } catch (error) {
      console.error(error)
      showNotice(`图片生成失败：${error?.message || error}`, 7000)
    } finally {
      setBusy(false)
    }
  }

  async function exportWorkbook() {
    const valid = validEntries()
    if (!valid.length) return

    setBusy(true, '正在生成表格…')
    try {
      const { createInvoiceWorkbook } = await import('./xlsx.js')
      const blob = await createInvoiceWorkbook(valid.map((entry) => entry.invoice))
      downloadBlob(blob, `XML发票_${todayStamp()}.xlsx`)
      showNotice('表格已生成，含「发票汇总」「发票明细」两张工作表。', 3600)
    } catch (error) {
      console.error(error)
      showNotice(`表格生成失败：${error?.message || error}`, 7000)
    } finally {
      setBusy(false)
    }
  }

  function openPicker() {
    fileInput.click()
  }

  fileInput.accept = XML_ACCEPT
  fileInput.addEventListener('change', async () => {
    await addFiles(fileInput.files)
    fileInput.value = ''
  })

  addBtn.addEventListener('click', openPicker)
  emptyAdd.addEventListener('click', openPicker)
  errorRetry.addEventListener('click', openPicker)
  clearBtn.addEventListener('click', () => {
    state.entries = []
    state.selectedId = null
    lastRenderKey = ''
    renderAll()
    showNotice('已清空。', 2200)
  })

  downloadPdf.addEventListener('click', () => exportPdf(true))
  downloadCurrent.addEventListener('click', () => exportPdf(false))
  downloadImage.addEventListener('click', exportImage)
  exportXlsx.addEventListener('click', exportWorkbook)

  for (const tab of tabs) {
    tab.addEventListener('click', () => setView(tab.dataset.view))
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const index = tabs.indexOf(tab)
      const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]
      next.focus()
      setView(next.dataset.view)
    })
  }

  zoomOut.addEventListener('click', () => setZoom(-1))
  zoomIn.addEventListener('click', () => setZoom(1))

  guideBtn.addEventListener('click', () => {
    if (!guideDialog.open) guideDialog.showModal()
  })
  guideClose.addEventListener('click', () => guideDialog.close())

  appbody.addEventListener('dragover', (event) => {
    event.preventDefault()
    appbody.classList.add('is-over')
  })
  appbody.addEventListener('dragleave', (event) => {
    if (!appbody.contains(event.relatedTarget)) appbody.classList.remove('is-over')
  })
  appbody.addEventListener('drop', (event) => {
    event.preventDefault()
    appbody.classList.remove('is-over')
    addFiles(event.dataTransfer?.files)
  })
  window.addEventListener('dragover', (event) => event.preventDefault())
  window.addEventListener('drop', (event) => {
    if (!appbody.contains(event.target)) event.preventDefault()
  })

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(zoomFrame)
      zoomFrame = requestAnimationFrame(applyZoom)
    })
    observer.observe(stageBody)
  }

  renderAll()
}