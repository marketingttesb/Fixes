type Props = {
  onOpen: () => void
}

export default function EmptyState({ onOpen }: Props) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="text-6xl font-bold text-gray-300 dark:text-gray-600">PDF</div>
      <h1 className="text-2xl font-semibold">No PDF open</h1>
      <p className="text-gray-500">Tap below to open a PDF file.</p>
      <button
        onClick={onOpen}
        className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-medium active:scale-95 transition"
      >
        Open PDF
      </button>
    </div>
  )
}
