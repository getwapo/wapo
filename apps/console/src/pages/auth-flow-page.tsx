import { WapoAuthClient } from '@nubea-ecomm/wapo-sdk'
import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { apiUrl } from '../app/runtime-config'
import { AuthLayout } from '../components/auth-layout'
import { PasswordInput } from '../components/password-input'
import { ErrorNotice, Field } from '../components/ui'

export function AuthFlowPage({ flow }: { flow: string }) {
  const { t, language } = useI18n()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const registration = flow === '/register'
  const confirmation = flow === '/confirm'
  const reset = flow === '/recover/end'
  const title = registration
    ? t('auth.registerTitle')
    : confirmation
      ? t('auth.confirm')
      : reset
        ? t('auth.newPassword')
        : flow === '/recover'
          ? t('auth.recover')
          : t('auth.resend')

  async function submit() {
    setBusy(true)
    setError(null)
    const client = new WapoAuthClient({
      baseUrl: apiUrl(),
      apiKey: '',
    })
    const query = new URLSearchParams(window.location.search)

    try {
      if (registration) {
        await client.register({ name, email, password, language })
      } else if (confirmation) {
        await client.confirm(query.get('cnf') || '')
      } else if (reset) {
        await client.resetPassword(query.get('token') || '', password)
      } else if (flow === '/recover') {
        await client.recover(email)
      } else {
        await client.resendConfirmation(email)
      }

      setDone(true)
    } catch (cause) {
      setError(cause)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      description={
        done
          ? confirmation
            ? t('auth.confirmed')
            : reset
              ? t('auth.resetDone')
              : t('auth.checkEmail')
          : registration
            ? t('auth.description')
            : confirmation
              ? t('auth.confirmDescription')
              : reset
                ? t('auth.resetDescription')
                : flow === '/recover'
                  ? t('auth.recoverDescription')
                  : t('auth.resendDescription')
      }
      footer={
        registration && !done ? (
          <>
            {t('auth.haveAccount')} <Link to="/">{t('signInAction')}</Link>
          </>
        ) : (
          <Link to="/">{t('auth.backToLogin')}</Link>
        )
      }
      title={title}
    >
      {!done && (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          {registration && (
            <Field label={t('name')}>
              <Input
                autoComplete="name"
                maxLength={120}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </Field>
          )}
          {!(confirmation || reset) && (
            <Field label="Email">
              <Input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="m@example.com"
                required
                type="email"
                value={email}
              />
            </Field>
          )}
          {(registration || reset) && (
            <Field
              hint={t('auth.passwordHint')}
              label={t('password')}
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
          )}
          <ErrorNotice error={error} />
          <Button
            className="w-full"
            disabled={busy}
          >
            {busy ? t('common.processing') : title}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
