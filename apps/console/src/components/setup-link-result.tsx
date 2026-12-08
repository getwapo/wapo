import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { Check, Copy, ExternalLink, Link2 } from 'lucide-react'
import { useState } from 'react'

export function SetupLinkResult({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)

  return (
    <div
      className="grid gap-3 rounded-lg border bg-muted/30 p-4"
      role="status"
    >
      <div className="flex items-center gap-2 font-medium text-sm">
        <Link2 className="size-4" />
        Enlace listo para compartir
      </div>
      <p className="text-muted-foreground text-xs">
        Compartilo con el titular del número.
      </p>
      <Input
        aria-label="Enlace de onboarding"
        className="bg-background text-xs"
        onFocus={(e) => e.target.select()}
        readOnly
        value={url}
      />
      <div className="flex gap-2">
        <Button
          onClick={() => {
            void navigator.clipboard
              .writeText(url)
              .then(() => {
                setCopied(true)
                setFailed(false)
              })
              .catch(() => setFailed(true))
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copiado' : 'Copiar enlace'}
        </Button>
        <Button
          asChild
          size="sm"
          variant="ghost"
        >
          <a
            href={url}
            rel="noreferrer"
            target="_blank"
          >
            Abrir enlace
            <ExternalLink />
          </a>
        </Button>
      </div>
      {failed && (
        <p className="text-destructive text-xs">
          Seleccioná el enlace y copialo manualmente.
        </p>
      )}
    </div>
  )
}
