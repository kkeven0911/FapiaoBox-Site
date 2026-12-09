import { OFD_WASM_URL, OFD_FONT_URL } from './constants.js'
import { pdfMeta } from './invoice.js'

export let ofdEngine = null

export const ofdPdfCache = new Map()

export class OfdEngine {
    constructor() {
      this.worker = new Worker(`/ofd/worker.js?wasm=${encodeURIComponent(OFD_WASM_URL)}`)
      this.nextId = 1
      this.pending = new Map()
      this.queue = Promise.resolve()
      this.ready = new Promise((resolve, reject) => {
        this.resolveReady = resolve
        this.rejectReady = reject
      })
      this.worker.onmessage = (event) => this.handle(event.data || {})
      this.worker.onerror = (event) => this.fail(event.message || 'OFD 引擎加载失败')
    }

    handle(message) {
      if (message.type === 'ready') {
        this.resolveReady()
        return
      }
      if (message.type === 'fatal') {
        this.fail(message.error || 'OFD 引擎加载失败')
        return
      }
      if (message.type === 'stream-chunk') {
        const task = this.pending.get(message.id)
        if (task?.onChunk) task.onChunk(new Uint8Array(message.value))
        this.worker.postMessage({ command: 'streamAck', target: message.id, sequence: message.sequence, error: null })
        return
      }
      const task = this.pending.get(message.id)
      if (!task) return
      this.pending.delete(message.id)
      if (message.ok) task.resolve(message.value)
      else task.reject(new Error(message.error || 'OFD 处理失败'))
    }

    fail(text) {
      const error = new Error(text)
      this.rejectReady(error)
      for (const task of this.pending.values()) task.reject(error)
      this.pending.clear()
    }

    request(command, payload = {}, transfer = [], onChunk) {
      return this.ready.then(() => new Promise((resolve, reject) => {
        const id = this.nextId++
        this.pending.set(id, { resolve, reject, onChunk })
        this.worker.postMessage({ id, command, ...payload }, transfer)
      }))
    }

    /** 引擎一次只保留一份打开的文档，打开、渲染、导出必须串行。 */
    run(task) {
      const next = this.queue.then(task, task)
      this.queue = next.catch(() => {})
      return next
    }
  }

export async function getOfdEngine() {
    if (!ofdEngine) {
      ofdEngine = (async () => {
        const engine = new OfdEngine()
        await engine.ready
        // OFD 发票不内嵌字体，只声明宋体/黑体等系统字体；不注册回退字体票面文字会整页消失。
        const response = await fetch(OFD_FONT_URL)
        if (!response.ok) throw new Error('OFD 字体加载失败')
        const font = await response.arrayBuffer()
        await engine.request('addFallbackFont', {
          data: font,
          family: 'Noto Sans SC',
          weight: 400,
          italic: false,
        }, [font])
        return engine
      })().catch((error) => {
        ofdEngine = null
        throw error
      })
    }
    return ofdEngine
  }

export function ofdError(error) {
    const text = error?.message || ''
    if (/加密|口令|password|encrypt/i.test(text)) return new Error('OFD 已加密，暂不支持')
    if (/加载 ofd\.wasm|字体加载|Failed to fetch|NetworkError/i.test(text)) {
      return new Error('OFD 渲染组件加载失败，请检查网络后重试')
    }
    if (/ZIP|zip|解析 OFD|not a valid/i.test(text)) return new Error('OFD 打不开，文件可能已损坏')
    return new Error('OFD 打不开')
  }

export async function openOfd(engine, file) {
    const bytes = await file.arrayBuffer()
    return engine.run(() => engine.request('open', { data: bytes }, [bytes]))
  }

export function bytesToDataUrl(bytes, type) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(new Error('缩略图生成失败'))
      reader.readAsDataURL(new Blob([bytes], { type }))
    })
  }

export async function renderOfdThumb(item) {
    const engine = await getOfdEngine()
    const bytes = await item.file.arrayBuffer()
    const png = await engine.run(async () => {
      await engine.request('open', { data: bytes }, [bytes])
      return engine.request('renderPage', {
        index: 0,
        options: { format: 'png', dpi: 24, background: '#FFFFFF' },
      })
    })
    return bytesToDataUrl(new Uint8Array(png), 'image/png')
  }

export function ofdPdf(item) {
    let task = ofdPdfCache.get(item.id)
    if (!task) {
      task = (async () => {
        const engine = await getOfdEngine()
        const bytes = await item.file.arrayBuffer()
        const chunks = await engine.run(async () => {
          const info = await engine.request('open', { data: bytes }, [bytes])
          const collected = []
          await engine.request('renderStream', {
            indices: info.pages.map((_, index) => index),
            options: { format: 'pdf', dpi: 72, background: '#FFFFFF' },
          }, [], (chunk) => collected.push(chunk))
          return collected
        })
        const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
        const out = new Uint8Array(total)
        let offset = 0
        for (const chunk of chunks) {
          out.set(chunk, offset)
          offset += chunk.length
        }
        return out
      })()
      ofdPdfCache.set(item.id, task)
      task.catch(() => ofdPdfCache.delete(item.id))
    }
    return task
  }

export async function ofdMeta(item) {
    try {
      return await pdfMeta(await ofdPdf(item))
    } catch {
      return { invoiceKey: '', invoices: [], types: [] }
    }
  }
