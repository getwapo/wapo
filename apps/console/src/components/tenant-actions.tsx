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
import { Button } from '@wapo/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@wapo/ui/dropdown-menu'
import {
  ArrowUpRight,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Settings2,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { TenantDeleteDialog } from './tenant-delete-dialog'
import { ErrorNotice } from './ui'

export function TenantActions({
  tenant,
  onOpen,
  onRename,
  onConfigure,
}: {
  tenant: Project
  onOpen: () => void
  onRename: () => void
  onConfigure: () => void
}) {
  const { admin, session, selectTenant } = useSession()
  const [deleting, setDeleting] = useState(false)
  const [toggling, setToggling] = useState(false)
  const active = tenant.status === 'active'
  const toggle = useAction(async () => {
    await admin.updateTenant(tenant.id, {
      status: active ? 'suspended' : 'active',
    })

    if (active && session?.tenantId === tenant.id) {
      selectTenant('', '')
    }

    setToggling(false)
  })

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={`Acciones de ${tenant.name}`}
            size="icon-sm"
            variant="ghost"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-44"
        >
          <DropdownMenuItem
            disabled={!active}
            onSelect={onOpen}
          >
            <ArrowUpRight />
            Abrir proyecto
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!active}
            onSelect={onConfigure}
          >
            <Settings2 />
            Configurar proyecto
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onRename}>
            <Pencil />
            Renombrar
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              toggle.reset()
              setToggling(true)
            }}
          >
            {active ? <Pause /> : <Play />}
            {active ? 'Suspender' : 'Reactivar'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => setDeleting(true)}
            variant="destructive"
          >
            <Trash2 />
            Eliminar proyecto
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TenantDeleteDialog
        onOpenChange={setDeleting}
        open={deleting}
        tenant={tenant}
      />
      <AlertDialog
        onOpenChange={(open) => {
          if (!toggle.isPending) {
            setToggling(open)
          }
        }}
        open={toggling}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {active ? 'Suspender proyecto' : 'Reactivar proyecto'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {active
                ? `Las claves de ${tenant.name} dejarán de funcionar hasta que lo reactives. Sus datos se conservan.`
                : `Se restablecerá el acceso por API de ${tenant.name}.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorNotice error={toggle.error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={toggle.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={toggle.isPending}
              onClick={(event) => {
                event.preventDefault()
                toggle.mutate()
              }}
            >
              {toggle.isPending
                ? 'Guardando…'
                : active
                  ? 'Suspender proyecto'
                  : 'Reactivar proyecto'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
