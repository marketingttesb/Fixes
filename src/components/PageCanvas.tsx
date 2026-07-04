import { useEffect, useRef, useState } from 'react'
import { renderPage } from '../lib/pdf'
import Watermark from './Watermark'

type Props = {
  pageNumber: number
  scale: number
}

const TIMEOUT_MS = 10_000

export default function PageCanvas({ pageNumber, scale }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [timedOut, setTimedOut] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const [errored, setErrored] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    setTimedOut(false)
    setErrored(false)

    const timer = window.setTimeout(() => {
      if (!cancelled) setTimedOut(true)
    }, TIMEOUT_MS)

    renderPage(pageNumber, canvas, scale).then((ok) => {
      if (!cancelled) {
        window.clearTimeout(timer)
        if (ok) {
          setTimedOut(false)
        } else {
          setErrored(true)
        }
      }
    })

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [pageNumber, scale, retryKey])

  if (errored) {
    return (
      <div className="my-4 mx-auto p-6 text-center text-sm text-red-600 bg-red-50 rounded-lg max-w-md">
        This page couldn't be rendered.
      </div>
    )
  }

  if (timedOut) {
    return (
      <div className="my-4 mx-auto p-6 text-center bg-gray-100 dark:bg-gray-800 rounded-lg max-w-md">
        <p className="text-sm mb-3">Taking too long to render…</p>
        <button
          onClick={() => setRetryKey((k) => k + 1)}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm"
        >
          Tap to retry
        </button>
      </div>
    )
  }

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        data-page={pageNumber}
        className="block my-2 mx-auto bg-white shadow"
      />
      <Watermark />
    </div>
  )
}
