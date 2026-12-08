import { Button } from '@wapo/ui/button'
import { SelectField } from '@wapo/ui/select-field'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { type TeamMember, teamRoles } from '../lib/team'
import { FormDialog } from './form-dialog'
import { ErrorNotice, Field } from './ui'

export function MemberRoleDialog({
  member,
  onClose,
}: {
  member: TeamMember
  onClose: () => void
}) {
  const { t } = useI18n()
  const { client } = useSession()
  const [role, setRole] = useState<string>(member.role)
  const save = useAction(async () => {
    await client.request('PATCH', `/v1/members/${member.id}`, { role })
    onClose()
  })

  return (
    <FormDialog
      contentClassName="sm:max-w-md"
      description={`${member.name} · ${member.email}`}
      onClose={() => {
        if (!save.isPending) {
          onClose()
        }
      }}
      title={t('team.editAccess')}
    >
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        <Field label={t('team.memberRole')}>
          <SelectField
            disabled={save.isPending}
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
        <ErrorNotice error={save.error} />
        <div className="flex justify-end gap-2">
          <Button
            disabled={save.isPending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            {t('common.cancel')}
          </Button>
          <Button disabled={save.isPending}>
            {t(save.isPending ? 'saving' : 'save')}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
