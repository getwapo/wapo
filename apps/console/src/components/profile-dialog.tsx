import { WapoError } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { Shuffle } from 'lucide-react'
import { Tabs } from 'radix-ui'
import { type FormEvent, useState } from 'react'
import { type Language, useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { nextAvatarVariant } from '../lib/avatar'
import { AccountSecurityPanel } from './account-security-panel'
import { FormDialog } from './form-dialog'
import { ErrorNotice, Field } from './ui'
import { UserAvatar } from './user-avatar'

export function ProfileDialog({
  onClose,
  initialTab = 'profile',
}: {
  onClose: () => void
  initialTab?: 'profile' | 'security'
}) {
  const { session, updateProfile } = useSession()
  const { t } = useI18n()
  const user = session?.user
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [language, setLanguage] = useState<Language>(user?.language || 'es')
  const [avatar, setAvatar] = useState(user?.avatar_variant || 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [tab, setTab] = useState(initialTab)

  if (!user) {
    return null
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    void updateProfile({ name, email, language, avatar_variant: avatar })
      .then(onClose)
      .catch((cause) =>
        setError(new Error(profileUpdateError(cause, t('profileError')))),
      )
      .finally(() => setBusy(false))
  }

  return (
    <FormDialog
      contentClassName="sm:max-w-lg"
      description={
        tab === 'security'
          ? t('auth.securityDescription')
          : t('profileDescription')
      }
      onClose={onClose}
      title={t('profile')}
    >
      <Tabs.Root
        onValueChange={(value) => setTab(value as 'profile' | 'security')}
        value={tab}
      >
        <Tabs.List
          aria-label={t('profile')}
          className="mb-5 grid grid-cols-2 rounded-lg bg-muted p-1"
        >
          <Tabs.Trigger
            className="rounded-md px-3 py-2 text-muted-foreground text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            value="profile"
          >
            {t('profile.details')}
          </Tabs.Trigger>
          <Tabs.Trigger
            className="rounded-md px-3 py-2 text-muted-foreground text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            value="security"
          >
            {t('profile.security')}
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content
          className="profile-tab-panel outline-none"
          value="profile"
        >
          <form
            className="grid gap-4"
            onSubmit={submit}
          >
            <div className="flex items-center gap-4 rounded-lg border p-3">
              <UserAvatar
                className="size-14"
                id={user.id}
                name={name || user.name}
                variant={avatar}
              />
              <div className="grid gap-1">
                <span className="font-medium text-sm">{t('avatar')}</span>
                <Button
                  onClick={() => setAvatar(nextAvatarVariant(user.id, avatar))}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Shuffle /> {t('anotherAvatar')}
                </Button>
              </div>
            </div>
            <Field label={t('name')}>
              <Input
                maxLength={120}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </Field>
            <Field label={t('email')}>
              <Input
                onChange={(event) => setEmail(event.target.value)}
                readOnly={!(user.all_projects && user.role === 'admin')}
                required
                type="email"
                value={email}
              />
            </Field>
            <Field label={t('language')}>
              <NativeSelect
                onChange={(event) =>
                  setLanguage(event.target.value as Language)
                }
                value={language}
              >
                <option value="es">{t('spanish')}</option>
                <option value="pt">{t('portuguese')}</option>
                <option value="en">{t('english')}</option>
              </NativeSelect>
            </Field>
            <ErrorNotice error={error} />
            <Button disabled={busy}>{busy ? t('saving') : t('save')}</Button>
          </form>
        </Tabs.Content>
        <Tabs.Content
          className="profile-tab-panel outline-none"
          value="security"
        >
          <AccountSecurityPanel />
        </Tabs.Content>
      </Tabs.Root>
    </FormDialog>
  )
}

function profileUpdateError(error: unknown, fallback: string) {
  if (!(error instanceof WapoError)) {
    return fallback
  }

  if (error.status === 405) {
    return 'El servidor todavía no admite perfiles. Reiniciá el API.'
  }

  if (error.status === 401) {
    return 'La sesión venció. Volvé a iniciar sesión.'
  }

  const body = error.body as { error?: { code?: string; message?: string } }

  if (body?.error?.code === 'already_exists') {
    return 'Ese correo electrónico ya pertenece a otro usuario.'
  }

  if (body?.error?.code === 'validation_error') {
    return body.error.message || fallback
  }

  return fallback
}
