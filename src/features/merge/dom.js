import { items } from './state.js'

export const input = document.getElementById('file')

export const pickBtn = document.getElementById('pick')

export const emptyAdd = document.getElementById('emptyAdd')

export const clearBtn = document.getElementById('clear')

export const stage = document.getElementById('stage')

export const stageBody = document.getElementById('stageBody')

export const stageTitle = document.getElementById('stageTitle')

export const stageHint = document.getElementById('stageHint')

export const useCount = document.getElementById('useCount')

export const useCountNum = document.getElementById('useCountNum')

export const emptyEl = document.getElementById('empty')

export const busyEl = document.getElementById('busy')

export const busyText = document.getElementById('busyText')

export let busyDepth = 0

export function pushBusy(text) {
    busyDepth += 1
    busyEl.hidden = false
    busyText.textContent = text
  }

export function popBusy() {
    busyDepth = Math.max(0, busyDepth - 1)
    if (!busyDepth) busyEl.hidden = true
  }

export const noticeEl = document.getElementById('notice')

export const pager = document.getElementById('pager')

export const pageNo = document.getElementById('pageNo')

export const prevPage = document.getElementById('prevPage')

export const nextPage = document.getElementById('nextPage')

export const zoomValue = document.getElementById('zoomValue')

export const modeScroll = document.getElementById('modeScroll')

export const modePage = document.getElementById('modePage')

export const statFiles = document.getElementById('statFiles')

export const statPages = document.getElementById('statPages')

export const statPer = document.getElementById('statPer')

export const paperTag = document.getElementById('paperTag')

export const downloadBtn = document.getElementById('download')

export const fileList = document.getElementById('fileList')

export const listEmpty = document.getElementById('listEmpty')

export const previewStack = document.getElementById('previewStack')

export const dupDialog = document.getElementById('dupDialog')

export const dupList = document.getElementById('dupList')

export const listHint = document.getElementById('listHint')

export const currentPer = () => Number(document.querySelector('input[name="per"]:checked').value)

export function notice(text) {
    if (!text) {
      noticeEl.hidden = true
      noticeEl.textContent = ''
      return
    }
    noticeEl.textContent = text
    noticeEl.hidden = false
  }

export function updateStats(pages) {
    const totalPages = items.reduce((sum, item) => sum + item.pages, 0)
    const per = currentPer()
    const pageCount = pages ?? (items.length ? Math.ceil(totalPages / per) : 0)

    statFiles.textContent = String(items.length)
    statPages.textContent = String(pageCount)
    statPer.textContent = `${per} 张`
    paperTag.hidden = per !== 1 && per !== 4
    stageTitle.textContent = items.length ? `已添加 ${items.length} 个文件` : '等待添加发票文件'
    stageHint.textContent = items.length ? `${pageCount} 页 · 每页 ${per} 张` : '添加后自动生成合并预览'

    clearBtn.disabled = items.length === 0
    listEmpty.hidden = items.length > 0
    fileList.hidden = items.length === 0
    listHint.hidden = items.length < 2
  }

export function setReady(ready) {
    downloadBtn.disabled = !ready
  }
