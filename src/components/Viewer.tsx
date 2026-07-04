import { useRef } from 'react'
import { useStore } from '../store'
import PageCanvas from './PageCanvas'

export default function Viewer() {
  const numPages = useStore((s) => s.numPages)
  const currentPage = useStore((s) => s.currentPage)
  const zoom = useStore((s) => s.zoom)
  const goNextPage = useStore((s) => s.goNextPage)
  const goPrevPage = useStore((s) => s.goPrevPage)
  const viewRef = useRef<HTMLDivElement>(null)
  const lastTapRef = useRef<number>(0)

  const handleClick = (e: React.MouseEvent) => {
    const el = viewRef.current
    if (!el) return
    const now = Date.now()
    const dt = now - lastTapRef.current
    lastTapRef.current = now
    if (dt < 300 && dt > 0) {
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left
      if (x < rect.width / 2) {
        goPrevPage()
      } else {
        goNextPage()
      }
    }
  }

  if (numPages === 0) return null

  return (
    <div
      ref={viewRef}
      onClick={handleClick}
      className="flex-1 overflow-auto bg-gray-200 dark:bg-gray-950 touch-pan-x touch-pan-y"
    >
      <div className="min-h-full flex items-center justify-center p-2" style={{ minWidth: '100vw' }}>
        <PageCanvas pageNumber={currentPage} scale={zoom} />
      </div>
    </div>
  )
}
