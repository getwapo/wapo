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
import { MoreHorizontal, Shield, UserMinus } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import type { TeamMember } from '../lib/team'
import { ErrorNotice } from './ui'

export function MemberActions({
  member,
  lastAdmin,
  onEdit,
}: {
  member: TeamMember
  lastAdmin: boolean
  onEdit: () => void
}) {
  const { t } = useI18n()
  const { client } = useSession()
  const [removing, setRemoving] = useState(false)
  const remove = useAction(async () => {
    await client.request('DELETE', `/v1/members/${member.id}`)
    setRemoving(false)
  })

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={`${t('common.actions')}: ${member.name}`}
            size="icon-sm"
            variant="ghost"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}>
            <Shield />
            {t('team.editAccess')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={lastAdmin}
            onSelect={() => {
              remove.reset()
              setRemoving(true)
            }}
            variant="destructive"
          >
            <UserMinus />
            {t('team.remove')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog
        onOpenChange={(open) => {
          if (!remove.isPending) {
            setRemoving(open)
          }
        }}
        open={removing}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('team.remove')}: {member.name}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('team.removeDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ErrorNotice error={remove.error} />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault()
                remove.mutate()
              }}
              variant="destructive"
            >
              {t(remove.isPending ? 'common.processing' : 'common.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
