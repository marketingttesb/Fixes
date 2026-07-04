import { useEffect, useState, useCallback } from 'react'

type Props = {
  children: React.ReactNode
}

export default function FocusHide({ children }: Props) {
  const [showCover, setShowCover] = useState(false)

  const hide = useCallback(() => {
    setShowCover(true)
  }, [])

  const reveal = useCallback(() => {
    setShowCover(false)
  }, [])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) hide()
    }
    const onBlur = () => hide()

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', onBlur)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', onBlur)
    }
  }, [hide])

  if (showCover) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-black text-white">
        <p className="text-lg mb-4">Content hidden</p>
        <button
          onClick={reveal}
          className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-medium"
        >
          Tap to view
        </button>
      </div>
    )
  }

  return <>{children}</>
}
