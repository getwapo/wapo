import { WapoAuthClient } from '@nubea-ecomm/wapo-sdk'
import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { AuthLayout } from '../components/auth-layout'
import { ErrorNotice, Field } from '../components/ui'

export function CreateProjectPage() {
  const { t } = useI18n()
  const { session, refreshAccess, disconnect } = useSession()
  const [createdProject, setCreatedProject] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function create() {
    if (!session) {
      return
    }

    setBusy(true)
    setError(null)

    try {
      let project = createdProject

      if (!project) {
        const result = await new WapoAuthClient({
          baseUrl: session.url,
          apiKey: session.key,
        }).createProject(name)

        project = result.data.id
        setCreatedProject(project)
      }

      await refreshAccess(project)
    } catch (cause) {
      setError(cause)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      description={t('auth.projectDescription')}
      footer={
        <Link
          search={{ profile: 'security' }}
          to="/"
        >
          {t('auth.security')}
        </Link>
      }
      secondary={
        <Button
          onClick={disconnect}
          variant="ghost"
        >
          {t('signOut')}
        </Button>
      }
      title={t('auth.firstProject')}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void create()
        }}
      >
        <Field label={t('auth.projectName')}>
          <Input
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </Field>
        <ErrorNotice error={error} />
        <Button disabled={busy}>
          {busy ? t('auth.creating') : t('auth.createProject')}
        </Button>
      </form>
    </AuthLayout>
  )
}
