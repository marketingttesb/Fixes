import { useEffect } from 'react'
import { useStore } from './store'
import { loadDocument } from './lib/pdf'
import Toolbar from './components/Toolbar'
import Viewer from './components/Viewer'
import EmptyState from './components/EmptyState'
import FocusHide from './components/FocusHide'

declare global {
  interface Window {
    __TAURI__?: any
  }
}

async function pickAndLoad(
  setFile: (f: any, n: number) => void,
  onError: (msg: string) => void,
) {
  try {
    const { open } = await import('@tauri-apps/plugin-dialog')
    const { readFile } = await import('@tauri-apps/plugin-fs')
    const selected = await open({
      multiple: false,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })
    if (!selected) return
    const path = selected as string
    const bytes = await readFile(path)
    const numPages = await loadDocument(bytes)
    const name = path.split(/[\\/]/).pop() || 'document.pdf'
    setFile({ path, name, bytes }, numPages)
  } catch (e) {
    onError(e instanceof Error ? e.message : 'Failed to open file')
  }
}

export default function App() {
  const file = useStore((s) => s.file)
  const theme = useStore((s) => s.theme)
  const setFile = useStore((s) => s.setFile)
  const setTheme = useStore((s) => s.setTheme)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    setTheme(mq.matches ? 'dark' : 'light')
  }, [setTheme])

  const handleOpen = () => {
    pickAndLoad(setFile, (msg) => alert(msg))
  }

  return (
    <FocusHide>
      <div
        className={
          'h-screen w-screen flex flex-col ' +
          (theme === 'dark'
            ? 'dark bg-gray-900 text-gray-100'
            : 'bg-white text-gray-900')
        }
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        {file && <Toolbar onOpen={handleOpen} />}
        <div className="flex-1 flex flex-col overflow-hidden select-none" onContextMenu={(e) => e.preventDefault()}>
          {file ? <Viewer /> : <EmptyState onOpen={handleOpen} />}
        </div>
      </div>
    </FocusHide>
  )
}
