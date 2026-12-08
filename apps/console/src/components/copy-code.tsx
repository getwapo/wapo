import { Button } from '@wapo/ui/button'
import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

export function CopyCode({
  value,
  label = 'Copiar',
}: {
  value: string
  label?: string
}) {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(false)

  return (
    <div className="my-3 overflow-hidden rounded-md border bg-muted/30">
      <div className="flex justify-end border-b px-2 py-1">
        <Button
          onClick={() => {
            void navigator.clipboard
              .writeText(value)
              .then(() => {
                setCopied(true)
                setError(false)
              })
              .catch(() => setError(true))
          }}
          size="xs"
          type="button"
          variant="ghost"
        >
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copiado' : label}
        </Button>
      </div>
      <pre className="overflow-x-auto p-4 text-xs leading-6">
        <code>{value}</code>
      </pre>
      {error && (
        <p className="px-4 pb-3 text-destructive text-xs">
          Seleccioná el texto y copialo manualmente.
        </p>
      )}
    </div>
  )
}
