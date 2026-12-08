import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { Checkbox } from '@wapo/ui/checkbox'
import { Input } from '@wapo/ui/input'
import { Label } from '@wapo/ui/label'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { apiUrl } from '../app/runtime-config'
import { useSession } from '../app/session-context'
import { AuthLayout } from '../components/auth-layout'
import { PasswordInput } from '../components/password-input'
import { ErrorNotice, Field } from '../components/ui'

export function LoginPage({ description }: { description?: string } = {}) {
  const { connectUser } = useSession()
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  return (
    <AuthLayout
      description={description || t('auth.loginDescription')}
      footer={
        <>
          {t('auth.noAccount')} <Link to="/register">{t('auth.register')}</Link>
        </>
      }
      secondary={
        <Link
          className="login-link"
          to="/confirm/resend"
        >
          {t('auth.resend')}
        </Link>
      }
      title={t('signIn')}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setBusy(true)
          setError(null)
          void connectUser(apiUrl(), email, password, remember)
            .catch(() => setError(new Error(t('signInError'))))
            .finally(() => setBusy(false))
        }}
      >
        <Field label="Email">
          <Input
            autoComplete="username"
            autoFocus
            onChange={(event) => setEmail(event.target.value)}
            placeholder="m@example.com"
            required
            type="email"
            value={email}
          />
        </Field>
        <div className="field">
          <div className="login-field-heading">
            <Label htmlFor="login-password">{t('password')}</Label>
            <Link
              className="login-link"
              to="/recover"
            >
              {t('auth.forgot')}
            </Link>
          </div>
          <PasswordInput
            autoComplete="current-password"
            id="login-password"
            onChange={(event) => setPassword(event.target.value)}
            required
            value={password}
          />
        </div>
        <Label className="remember-session">
          <Checkbox
            checked={remember}
            onCheckedChange={(checked) => setRemember(checked === true)}
          />
          {t('remember')}
        </Label>
        <ErrorNotice error={error} />
        <Button
          className="w-full"
          disabled={busy}
        >
          {busy ? t('signingIn') : t('signInAction')}
        </Button>
      </form>
    </AuthLayout>
  )
}
