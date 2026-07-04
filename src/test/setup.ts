// jsdom doesn't include Path2D; provide a minimal polyfill for PDF.js
if (typeof globalThis.Path2D === 'undefined') {
  class Path2DShim {
    addPath() {}
    closePath() {}
    moveTo() {}
    lineTo() {}
    bezierCurveTo() {}
    quadraticCurveTo() {}
    arc() {}
    arcTo() {}
    ellipse() {}
    rect() {}
  }
  // @ts-expect-error Path2D not in type lib
  globalThis.Path2D = Path2DShim
}

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as pdfjsLib from 'pdfjs-dist'

// Provide the PDF.js worker as a data URL so the test environment
// (jsdom/Node.js) can set up a fake worker without a real fetch.
const workerContent = readFileSync(
  resolve(__dirname, '../../node_modules/pdfjs-dist/build/pdf.worker.min.mjs'),
  'utf-8',
)
pdfjsLib.GlobalWorkerOptions.workerSrc =
  `data:application/javascript;base64,${Buffer.from(workerContent).toString('base64')}`

// Mock HTMLCanvasElement.getContext for jsdom (no native canvas support).
// Returns a minimal mock context so PDF rendering tests can run.
// @ts-expect-error - overriding getContext to return mock for jsdom
HTMLCanvasElement.prototype.getContext = function () {
  const width = this.width || 300
  const height = this.height || 150
  const size = width * height * 4
  const data = new Uint8ClampedArray(size)
  // Fill with some non-white content so the test can verify rendering happened
  for (let i = 0; i < size; i += 4) {
    data[i] = 200      // R
    data[i + 1] = 200  // G
    data[i + 2] = 200  // B
    data[i + 3] = 255  // A
  }

  const doNothing = () => {}
  const identityMatrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }
  const ctxMock = {
    canvas: this,
    width,
    height,
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: w,
      height: h,
      colorSpace: 'srgb',
      data: new Uint8ClampedArray(data.slice(0, w * h * 4)),
    }),
    putImageData: doNothing,
    drawImage: doNothing,
    fillRect: doNothing,
    clearRect: doNothing,
    save: doNothing,
    restore: doNothing,
    translate: doNothing,
    scale: doNothing,
    rotate: doNothing,
    transform: doNothing,
    setTransform: doNothing,
    getTransform: () => identityMatrix,
    fillText: doNothing,
    strokeText: doNothing,
    measureText: () => ({ width: 0 }),
    beginPath: doNothing,
    closePath: doNothing,
    moveTo: doNothing,
    lineTo: doNothing,
    bezierCurveTo: doNothing,
    quadraticCurveTo: doNothing,
    arc: doNothing,
    arcTo: doNothing,
    rect: doNothing,
    ellipse: doNothing,
    fill: doNothing,
    stroke: doNothing,
    clip: doNothing,
    createLinearGradient: () => ({ addColorStop: doNothing }),
    createRadialGradient: () => ({ addColorStop: doNothing }),
    createPattern: () => null,
    isPointInPath: () => false,
    isPointInStroke: () => false,
    setLineDash: doNothing,
    getLineDash: () => [],
    setGlobalAlpha: doNothing,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    miterLimit: 10,
    strokeStyle: '#000',
    fillStyle: '#000',
    font: '10px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  }
  return ctxMock as unknown as CanvasRenderingContext2D
}
