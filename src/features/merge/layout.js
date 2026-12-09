import { A4, SAFE } from './constants.js'
import { items } from './state.js'
import { getPdfLib } from './engines.js'
import { ofdPdf } from './ofd.js'
import { imageBytes } from './image.js'

export function visibleBox(page) {
    const rect = (box) => ({
      left: Math.min(box.x, box.x + box.width),
      bottom: Math.min(box.y, box.y + box.height),
      right: Math.max(box.x, box.x + box.width),
      top: Math.max(box.y, box.y + box.height),
    })
    const media = rect(page.getMediaBox())
    const crop = rect(page.getCropBox())
    const left = Math.max(media.left, crop.left)
    const bottom = Math.max(media.bottom, crop.bottom)
    const right = Math.min(media.right, crop.right)
    const top = Math.min(media.top, crop.top)
    if (right - left < 20 || top - bottom < 20) return media
    return { left, bottom, right, top }
  }

export async function embedPdf(out, bytes, crops) {
    const { PDFDocument } = await getPdfLib()
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
    const pages = src.getPages()
    const boxes = pages.map((page, index) => {
      const visible = visibleBox(page)
      const cut = crops?.[index]?.box
      if (!cut) return visible
      const box = {
        left: Math.max(visible.left, cut.left),
        bottom: Math.max(visible.bottom, cut.bottom),
        right: Math.min(visible.right, cut.right),
        top: Math.min(visible.top, cut.top),
      }
      return box.right - box.left > 20 && box.top - box.bottom > 20 ? box : visible
    })
    const embedded = await out.embedPages(pages, boxes)
    return embedded.map((ref, index) => ({
      kind: 'page',
      ref,
      w: boxes[index].right - boxes[index].left,
      h: boxes[index].top - boxes[index].bottom,
      rot: pages[index].getRotation().angle,
    }))
  }

export async function embedItem(out, item) {
    if (item.kind === 'pdf') {
      return embedPdf(out, await item.file.arrayBuffer(), item.crops)
    }
    if (item.kind === 'ofd') {
      return embedPdf(out, await ofdPdf(item), item.crops)
    }
    const { bytes, type } = await imageBytes(item.file, item.crops?.[0]?.frac)
    const ref = type === 'image/png' ? await out.embedPng(bytes) : await out.embedJpg(bytes)
    return [{ kind: 'image', ref, w: ref.width, h: ref.height, rot: 0 }]
  }

export function placed(entry, box, degrees) {
    const rot = (((Math.round(entry.rot / 90) * 90) % 360) + 360) % 360
    const swap = rot === 90 || rot === 270
    const outW = swap ? entry.h : entry.w
    const outH = swap ? entry.w : entry.h
    const scale = Math.min(box.w / outW, box.h / outH)
    const w = entry.w * scale
    const h = entry.h * scale
    const fw = swap ? h : w
    const fh = swap ? w : h
    const fx = box.x + (box.w - fw) / 2
    const fy = box.y + (box.h - fh) / 2
    const rect = { x: fx, y: fy, w: fw, h: fh }
    if (rot === 0) return { draw: { x: fx, y: fy, width: w, height: h }, rect }
    if (rot === 180) return { draw: { x: fx + fw, y: fy + fh, width: w, height: h, rotate: degrees(180) }, rect }
    if (rot === 90) return { draw: { x: fx, y: fy + fh, width: w, height: h, rotate: degrees(270) }, rect }
    return { draw: { x: fx + fw, y: fy, width: w, height: h, rotate: degrees(90) }, rect }
  }

export async function merge(options) {
    const { PDFDocument, StandardFonts, degrees, rgb } = await getPdfLib()
    const per = [1, 2, 3, 4].includes(options.per) ? options.per : 3
    const { cuts, stroke, serial } = options
    const out = await PDFDocument.create()
    const cols = per === 4 ? 2 : 1
    const rows = per === 4 ? 2 : per
    // 一页一张、一页四张都用横向 A4：发票本身是横版，单张铺满整页更省纸
    const [pageW, pageH] = per === 1 || per === 4 ? [A4[1], A4[0]] : A4
    // 上下不设边距：按每页张数把纸高等分，裁切线正好落在等分处
    const cellW = pageW / cols
    const cellH = pageH / rows
    const dashColor = rgb(0.78, 0.8, 0.84)
    const strokeColor = rgb(0.85, 0.86, 0.88)
    const font = serial ? await out.embedFont(StandardFonts.Helvetica) : null

    if (options.summary) {
      const { summaryBytes } = await import('./summary.js')
      const image = await out.embedPng(await summaryBytes(per))
      const summaryPage = out.addPage([pageW, pageH])
      summaryPage.drawImage(image, { x: 0, y: 0, width: pageW, height: pageH })
    }

    let slot = 0
    let page = null

    for (const item of items) {
      const entries = await embedItem(out, item)
      for (const entry of entries) {
        if (slot % per === 0) {
          page = out.addPage([pageW, pageH])
          if (cuts) {
            // 裁切线横贯整张纸，两端不留白，方便沿纸边直接裁
            for (let r = 1; r < rows; r += 1) {
              const y = pageH - cellH * r
              page.drawLine({
                start: { x: 0, y },
                end: { x: pageW, y },
                thickness: 0.5,
                dashArray: [3, 3],
                color: dashColor,
              })
            }
            for (let c = 1; c < cols; c += 1) {
              const x = cellW * c
              page.drawLine({
                start: { x, y: 0 },
                end: { x, y: pageH },
                thickness: 0.5,
                dashArray: [3, 3],
                color: dashColor,
              })
            }
          }
        }

        const index = slot % per
        const col = index % cols
        const row = Math.floor(index / cols)
        const serialPad = serial ? 14 : 0
        const box = {
          x: cellW * col + SAFE + serialPad,
          y: pageH - cellH * (row + 1) + SAFE,
          w: cellW - SAFE * 2 - serialPad * 2,
          h: cellH - SAFE * 2,
        }
        const { draw, rect } = placed(entry, box, degrees)
        if (entry.kind === 'image') page.drawImage(entry.ref, draw)
        else page.drawPage(entry.ref, draw)

        if (stroke) {
          page.drawRectangle({
            x: rect.x,
            y: rect.y,
            width: rect.w,
            height: rect.h,
            borderColor: strokeColor,
            borderWidth: 0.5,
          })
        }
        if (serial && font) {
          const badge = rgb(0.42, 0.47, 0.53)
          const radius = 8
          const centerX = rect.x - radius - 4
          const centerY = Math.min(rect.y + rect.h - radius - 2, pageH - radius - 3)
          page.drawCircle({
            x: centerX,
            y: centerY,
            size: radius,
            color: rgb(1, 1, 1),
            borderColor: badge,
            borderWidth: 0.8,
          })
          const label = String(slot + 1)
          const size = label.length > 1 ? 6.5 : 7.5
          const width = font.widthOfTextAtSize(label, size)
          page.drawText(label, {
            x: centerX - width / 2,
            y: centerY - size * 0.34,
            size,
            font,
            color: badge,
          })
        }
        slot += 1
      }
    }

    return { bytes: await out.save(), pages: out.getPageCount(), slots: slot }
  }
