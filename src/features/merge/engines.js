import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export let pdfLib = null

export async function getPdfjs() {
    if (!pdfLib) {
      const pdfjs = await import('pdfjs-dist')
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
      pdfLib = pdfjs
    }
    return pdfLib
  }

export let pdfLibLoading = null

export function getPdfLib() {
    if (!pdfLibLoading) pdfLibLoading = import('pdf-lib')
    return pdfLibLoading
  }
