import { LoaderCircle } from 'lucide-react'

export function ChatLoader({
  label = 'Cargando conversación',
  full = false,
}: {
  label?: string
  full?: boolean
}) {
  return (
    <div
      aria-label={label}
      aria-live="polite"
      className={`chat-loader${full ? 'chat-loader-full' : ''}`}
      role="status"
    >
      <LoaderCircle aria-hidden="true" />
      <span>{label}…</span>
    </div>
  )
}
