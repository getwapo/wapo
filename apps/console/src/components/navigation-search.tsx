import { useNavigate } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@wapo/ui/dialog'
import { Input } from '@wapo/ui/input'
import { useEffect, useState } from 'react'
import { useI18n } from '../app/i18n'
import { navigation, navigationLabel } from '../app/navigation'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'

export function NavigationSearch({
  open,
  onOpenChange,
  onNavigate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: () => void
}) {
  const { session } = useSession()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(!open)
      }
    }

    window.addEventListener('keydown', shortcut)

    return () => window.removeEventListener('keydown', shortcut)
  }, [open, onOpenChange])
  const results = navigation.filter(
    (item) =>
      permissions(session).canVisit(item.to) &&
      `${navigationLabel(item, t)} ${t(item.group)}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  )

  return (
    <Dialog
      onOpenChange={(value) => {
        onOpenChange(value)

        if (!value) {
          setQuery('')
        }
      }}
      open={open}
    >
      <DialogContent
        aria-describedby={undefined}
        className="gap-3 sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>{t('searchWapo')}</DialogTitle>
        </DialogHeader>
        <Input
          aria-label={t('searchScreen')}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          value={query}
        />
        <div className="grid max-h-80 gap-1 overflow-y-auto">
          {results.map((item) => (
            <Button
              className="justify-start"
              key={item.to}
              onClick={() => {
                void navigate({ to: item.to })
                onOpenChange(false)
                setQuery('')
                onNavigate()
              }}
              variant="ghost"
            >
              <item.icon />
              <span>{navigationLabel(item, t)}</span>
              <span className="ml-auto text-muted-foreground text-xs">
                {t(item.group)}
              </span>
            </Button>
          ))}
          {!results.length && (
            <p className="py-6 text-center text-muted-foreground text-sm">
              {t('noResults')}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
