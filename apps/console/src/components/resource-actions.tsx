import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@wapo/ui/alert-dialog'
import { Button } from '@wapo/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@wapo/ui/dropdown-menu'
import { MoreHorizontal, Trash2 } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { ErrorNotice } from './ui'

export function ResourceActions({
  name,
  actions = [],
  destructive,
}: {
  name: string
  actions?: { label: string; icon?: ReactNode; onSelect: () => void }[]
  destructive: {
    label: string
    description: string
    disabled?: boolean
    onConfirm: () => unknown
  }
}) {
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const { session } = useSession()

  if (!permissions(session).canWrite) {
    return null
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={`Acciones de ${name}`}
            size="icon-sm"
            variant="ghost"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map((action) => (
            <DropdownMenuItem
              key={action.label}
              onSelect={action.onSelect}
            >
              {action.icon}
              {action.label}
            </DropdownMenuItem>
          ))}
          {actions.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem
            disabled={destructive.disabled}
            onSelect={() => setConfirming(true)}
            variant="destructive"
          >
            <Trash2 />
            {destructive.label}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog
        onOpenChange={(open) => {
          if (!pending) {
            setConfirming(open)
            setError(null)
          }
        }}
        open={confirming}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{destructive.label}</AlertDialogTitle>
            <AlertDialogDescription>
              {destructive.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorNotice error={error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={destructive.disabled || pending}
              onClick={async (event) => {
                event.preventDefault()
                setPending(true)
                setError(null)

                try {
                  await destructive.onConfirm()
                  setConfirming(false)
                } catch (cause) {
                  setError(cause)
                } finally {
                  setPending(false)
                }
              }}
            >
              {pending ? 'Procesando…' : 'Confirmar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
