import { useStore } from '../store'

type Props = {
  onOpen: () => void
}

export default function Toolbar({ onOpen }: Props) {
  const numPages = useStore((s) => s.numPages)
  const currentPage = useStore((s) => s.currentPage)
  const zoom = useStore((s) => s.zoom)
  const setZoom = useStore((s) => s.setZoom)
  const goNextPage = useStore((s) => s.goNextPage)
  const goPrevPage = useStore((s) => s.goPrevPage)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <div className="flex items-center gap-1">
        <button
          onClick={onOpen}
          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium"
        >
          Open
        </button>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={goPrevPage}
          disabled={currentPage <= 1}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 disabled:opacity-30"
          aria-label="Previous page"
        >
          ◀
        </button>
        <span className="text-sm tabular-nums">
          {numPages > 0 ? `${currentPage} / ${numPages}` : '—'}
        </span>
        <button
          onClick={goNextPage}
          disabled={currentPage >= numPages}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 disabled:opacity-30"
          aria-label="Next page"
        >
          ▶
        </button>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => setZoom(zoom - 0.25)}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800"
          aria-label="Zoom out"
        >
          −
        </button>
        <span className="text-xs tabular-nums w-10 text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom(zoom + 0.25)}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 ml-2"
          aria-label="Toggle theme"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>
    </div>
  )
}
