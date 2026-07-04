type Props = {
  text?: string
}

export default function Watermark({ text = 'Copyright © Company' }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <div
        className="text-gray-400/15 dark:text-gray-500/15 text-2xl font-bold whitespace-nowrap"
        style={{
          transform: 'rotate(-30deg)',
          transformOrigin: 'center center',
        }}
      >
        {text}
        <span className="inline-block mx-16" />
        {text}
      </div>
    </div>
  )
}
