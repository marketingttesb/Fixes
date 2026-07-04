import * as pdfjsLib from 'pdfjs-dist'
import rawWorkerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = rawWorkerSrc
}

let currentDoc: pdfjsLib.PDFDocumentProxy | null = null
let renderSeq = 0
let rendering = false

export async function loadDocument(bytes: Uint8Array): Promise<number> {
  if (currentDoc) {
    await currentDoc.destroy()
    currentDoc = null
  }
  const task = pdfjsLib.getDocument({ data: bytes, useWorkerFetch: false })
  currentDoc = await task.promise
  return currentDoc.numPages
}

export async function renderPage(
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale = 1.0,
): Promise<boolean> {
  if (!currentDoc) return false
  const seq = ++renderSeq

  while (rendering) {
    await new Promise((r) => setTimeout(r, 30))
    if (seq !== renderSeq) return false
  }

  rendering = true
  try {
    currentDoc.cleanup()
    const page = await currentDoc.getPage(pageNumber)
    const viewport = page.getViewport({ scale })
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return false
    await page.render({ canvasContext: ctx, viewport }).promise
    page.cleanup()
    return seq === renderSeq
  } catch {
    return false
  } finally {
    rendering = false
  }
}

export function destroy(): void {
  renderSeq++
  rendering = false
  if (currentDoc) {
    currentDoc.destroy()
    currentDoc = null
  }
}

export function getDocument(): pdfjsLib.PDFDocumentProxy | null {
  return currentDoc
}
