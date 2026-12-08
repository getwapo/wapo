import type { Project } from '@nubea-ecomm/wapo-sdk'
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
import { Input } from '@wapo/ui/input'
import { Label } from '@wapo/ui/label'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { ErrorNotice } from './ui'

export function TenantDeleteDialog({
  tenant,
  open,
  onOpenChange,
}: {
  tenant: Project
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { admin, session, selectTenant } = useSession()
  const [confirmation, setConfirmation] = useState('')
  const remove = useAction(async () => {
    await admin.deleteTenant(tenant.id)

    if (session?.tenantId === tenant.id) {
      selectTenant('', '')
    }

    onOpenChange(false)
  })

  return (
    <AlertDialog
      onOpenChange={(value) => {
        if (!remove.isPending) {
          onOpenChange(value)
          setConfirmation('')
          remove.reset()
        }
      }}
      open={open}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar proyecto</AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminará {tenant.name} y todos sus customers, conexiones, chats,
            mensajes, webhooks y eventos de Wapo. Sus claves dejarán de
            funcionar. Esta acción es permanente. Los números y cuentas externos
            se conservan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-2">
          <Label htmlFor={`delete-${tenant.id}`}>
            Escribí {tenant.name} para confirmar
          </Label>
          <Input
            autoComplete="off"
            id={`delete-${tenant.id}`}
            onChange={(e) => setConfirmation(e.target.value)}
            value={confirmation}
          />
        </div>
        <ErrorNotice error={remove.error} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={confirmation !== tenant.name || remove.isPending}
            onClick={(event) => {
              event.preventDefault()
              remove.mutate()
            }}
            variant="destructive"
          >
            {remove.isPending ? 'Eliminando…' : 'Eliminar proyecto'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
