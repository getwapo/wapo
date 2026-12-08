import { Button } from '@wapo/ui/button'
import { useEffect, useState } from 'react'
import { useI18n } from '../app/i18n'
import { apiUrl } from '../app/runtime-config'
import { AuthLayout } from '../components/auth-layout'
import { PasswordInput } from '../components/password-input'
import { ErrorNotice, Field } from '../components/ui'

interface Invitation {
  email: string
  expires_at: string
  name: string
}

export function AcceptInvitationPage() {
  const { t } = useI18n()
  const token = new URLSearchParams(window.location.search).get('token')
  const baseURL = apiUrl()
  const [invitation, setInvitation] = useState<Invitation | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    if (!token) {
      setError(new Error(t('invitation.invalidLink')))

      return
    }

    void fetch(`${baseURL}/auth/v1/invitations/${encodeURIComponent(token)}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(t('invitation.unavailable'))
        }

        return (await response.json()) as { data: Invitation }
      })
      .then((response) => setInvitation(response.data))
      .catch(setError)
  }, [baseURL, token, t])

  return (
    <AuthLayout
      description={
        accepted
          ? t('invitation.acceptedDescription')
          : invitation
            ? `${invitation.name}, ${t('invitation.createPasswordFor')} ${invitation.email}.`
            : t('invitation.verifying')
      }
      title={accepted ? t('invitation.acceptedTitle') : t('invitation.title')}
    >
      {accepted ? (
        <Button
          asChild
          className="w-full"
        >
          <a href="/">{t('signInAction')}</a>
        </Button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()

            if (!token) {
              return
            }

            setBusy(true)
            setError(null)
            void fetch(
              `${baseURL}/auth/v1/invitations/${encodeURIComponent(token)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password }),
              },
            )
              .then((response) => {
                if (!response.ok) {
                  throw new Error(
                    response.status === 422
                      ? t('invitation.passwordLength')
                      : t('invitation.unavailable'),
                  )
                }

                setAccepted(true)
              })
              .catch(setError)
              .finally(() => setBusy(false))
          }}
        >
          {invitation && (
            <Field
              hint={t('invitation.passwordHint')}
              label={t('invitation.createPassword')}
            >
              <PasswordInput
                autoComplete="new-password"
                autoFocus
                maxLength={72}
                minLength={12}
                onChange={(event) => setPassword(event.target.value)}
                required
                strength
                value={password}
              />
            </Field>
          )}
          <ErrorNotice error={error} />
          {invitation && (
            <Button
              className="w-full"
              disabled={busy}
            >
              {busy ? t('invitation.accepting') : t('invitation.accept')}
            </Button>
          )}
        </form>
      )}
    </AuthLayout>
  )
}
