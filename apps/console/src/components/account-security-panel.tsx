import { Button } from '@wapo/ui/button'
import { Monitor } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { useAction, useApi } from '../hooks/use-api'
import { PasswordInput } from './password-input'
import { ErrorNotice, Field, Loading } from './ui'

export function AccountSecurityPanel() {
  const { t, language } = useI18n()
  const { admin, disconnect } = useSession()
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const sessions = useApi<{
    data: { id: string; expires_at: string; current: boolean }[]
  }>('/auth/v1/sessions', { admin: true })
  const change = useAction(async () => {
    await admin.request('POST', '/auth/v1/password', {
      current_password: currentPassword,
      password,
    })
    disconnect()
  })
  const revoke = useAction(async (id: string) => {
    await admin.request('DELETE', `/auth/v1/sessions/${id}`)
  })

  return (
    <>
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault()
          change.mutate()
        }}
      >
        <Field label={t('auth.currentPassword')}>
          <PasswordInput
            autoComplete="current-password"
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            value={currentPassword}
          />
        </Field>
        <Field
          hint={t('auth.changeHint')}
          label={t('auth.newPassword')}
        >
          <PasswordInput
            autoComplete="new-password"
            maxLength={72}
            minLength={12}
            onChange={(event) => setPassword(event.target.value)}
            required
            strength
            value={password}
          />
        </Field>
        <Button
          className="w-full"
          disabled={change.isPending}
        >
          {t('auth.changePassword')}
        </Button>
      </form>
      <ErrorNotice error={change.error || sessions.error || revoke.error} />
      <h2 className="mt-6 mb-3 border-t pt-5 font-medium text-sm">
        {t('auth.sessions')}
      </h2>
      {sessions.isLoading && <Loading />}
      {sessions.data?.data.map((session) => (
        <div
          className="mb-2 flex flex-wrap items-center gap-3 rounded-lg border p-3"
          key={session.id}
        >
          <Monitor
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <div className="min-w-0 flex-1">
            <p className="m-0 font-medium text-sm">
              {session.current ? t('auth.thisSession') : t('auth.otherSession')}
            </p>
            <p className="m-0 text-muted-foreground text-xs">
              {t('auth.expires')}{' '}
              {new Intl.DateTimeFormat(language, {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(session.expires_at))}
            </p>
          </div>
          <Button
            disabled={revoke.isPending}
            onClick={() =>
              revoke.mutate(session.id, {
                onSuccess: () => {
                  if (session.current) {
                    disconnect()
                  }
                },
              })
            }
            size="sm"
            variant="ghost"
          >
            {t('signOut')}
          </Button>
        </div>
      ))}
    </>
  )
}
