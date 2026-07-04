import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadDocument, renderPage, destroy } from './service'

describe('pdf service', () => {
  let bytes: Uint8Array
  let numPages: number

  beforeAll(async () => {
    const path = resolve(__dirname, 'fixtures/one-page.pdf')
    const buf = readFileSync(path)
    bytes = new Uint8Array(buf)
    numPages = await loadDocument(bytes)
  })

  it('loads document and reports page count', () => {
    expect(numPages).toBeGreaterThanOrEqual(1)
  })

  it('renders page to a canvas with non-blank pixels', async () => {
    const canvas = document.createElement('canvas')
    await renderPage(1, canvas)
    const ctx = canvas.getContext('2d')!
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    let nonWhitePixels = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) {
        nonWhitePixels++
      }
    }
    expect(nonWhitePixels).toBeGreaterThan(0)
  })

  it('destroys the document', () => {
    destroy()
  })
})
