import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { SelectField } from '@wapo/ui/select-field'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { teamRoles } from '../lib/team'
import { FormDialog } from './form-dialog'
import { ErrorNotice, Field } from './ui'

export function InviteMemberDialog({
  onClose,
  onSent,
}: {
  onClose: () => void
  onSent: () => void
}) {
  const { t } = useI18n()
  const { client } = useSession()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')
  const invite = useAction(async () => {
    await client.request('POST', '/v1/members', { email, role })
    onSent()
  })

  return (
    <FormDialog
      contentClassName="sm:max-w-md"
      description={t('team.inviteDescription')}
      onClose={() => {
        if (!invite.isPending) {
          onClose()
        }
      }}
      title={t('team.invite')}
    >
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault()
          invite.mutate()
        }}
      >
        <Field label={t('team.email')}>
          <Input
            autoComplete="email"
            autoFocus
            disabled={invite.isPending}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="m@example.com"
            required
            type="email"
            value={email}
          />
        </Field>
        <Field label={t('team.role')}>
          <SelectField
            disabled={invite.isPending}
            onValueChange={setRole}
            value={role}
          >
            {teamRoles.map(([value, key]) => (
              <option
                key={value}
                value={value}
              >
                {t(key)}
              </option>
            ))}
          </SelectField>
        </Field>
        <ErrorNotice error={invite.error} />
        <div className="flex justify-end gap-2">
          <Button
            disabled={invite.isPending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            {t('common.cancel')}
          </Button>
          <Button disabled={invite.isPending}>
            {t(invite.isPending ? 'team.sending' : 'team.send')}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
