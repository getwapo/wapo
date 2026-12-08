import type { ConsoleUser } from '@nubea-ecomm/wapo-sdk'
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
import {
  KeyRound,
  MoreHorizontal,
  Shield,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { ErrorNotice } from './ui'

export function UserActions({
  user,
  lastActive,
  onReset,
  onAccess,
}: {
  user: ConsoleUser
  lastActive: boolean
  onReset: () => void
  onAccess: () => void
}) {
  const { admin, session, disconnect } = useSession()
  const [action, setAction] = useState<'toggle' | 'delete' | null>(null)
  const change = useAction(async () => {
    if (action === 'delete') {
      await admin.deleteUser(user.id)
    } else {
      await admin.updateUser(user.id, { active: !user.active })
    }

    setAction(null)

    if (user.id === session?.user?.id && (action === 'delete' || user.active)) {
      disconnect()
    }
  })

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={`Acciones de ${user.name}`}
            size="icon-sm"
            variant="ghost"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onAccess}>
            <Shield />
            Editar acceso
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onReset}>
            <KeyRound />
            Cambiar contraseña
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={lastActive || user.invitation_pending}
            onSelect={() => {
              change.reset()
              setAction('toggle')
            }}
          >
            {user.active ? <UserX /> : <UserCheck />}
            {user.active ? 'Desactivar' : 'Activar'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={lastActive}
            onSelect={() => {
              change.reset()
              setAction('delete')
            }}
            variant="destructive"
          >
            <Trash2 />
            Eliminar usuario
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog
        onOpenChange={(open) => {
          if (!(open || change.isPending)) {
            setAction(null)
          }
        }}
        open={action !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {action === 'delete'
                ? 'Eliminar usuario'
                : user.active
                  ? 'Desactivar usuario'
                  : 'Activar usuario'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {action === 'delete'
                ? `Se eliminará a ${user.name} (${user.email}) y se cerrarán todas sus sesiones. Esta acción es permanente.`
                : `${user.active ? 'Se desactivará' : 'Se activará'} el acceso de ${user.email} a la consola.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorNotice error={change.error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={change.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={change.isPending}
              onClick={(event) => {
                event.preventDefault()
                change.mutate()
              }}
              variant={action === 'delete' ? 'destructive' : 'default'}
            >
              {change.isPending
                ? 'Guardando…'
                : action === 'delete'
                  ? 'Eliminar usuario'
                  : 'Confirmar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
