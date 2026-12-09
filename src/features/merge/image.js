export async function decodeImage(file) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      throw new Error('图片打不开，换一张试试')
    }
  }

export async function imageBytes(file, frac) {
    const bitmap = await decodeImage(file)
    const scale = Math.min(1, 2600 / Math.max(bitmap.width, bitmap.height))
    const source = document.createElement('canvas')
    source.width = Math.round(bitmap.width * scale)
    source.height = Math.round(bitmap.height * scale)
    const sctx = source.getContext('2d')
    sctx.fillStyle = '#fff'
    sctx.fillRect(0, 0, source.width, source.height)
    sctx.drawImage(bitmap, 0, 0, source.width, source.height)
    bitmap.close?.()

    let canvas = source
    if (frac) {
      const sx = Math.round(frac.x0 * source.width)
      const sy = Math.round(frac.y0 * source.height)
      const sw = Math.round((frac.x1 - frac.x0) * source.width)
      const sh = Math.round((frac.y1 - frac.y0) * source.height)
      if (sw >= 8 && sh >= 8) {
        canvas = document.createElement('canvas')
        canvas.width = sw
        canvas.height = sh
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, sw, sh)
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh)
      }
    }

    const keepPng = file.type === 'image/png' && canvas.width * canvas.height <= 4_000_000
    const type = keepPng ? 'image/png' : 'image/jpeg'
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92))
    if (!blob) throw new Error('图片转换失败')
    return { bytes: new Uint8Array(await blob.arrayBuffer()), type }
  }
