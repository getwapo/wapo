import { NativeSelect } from '@wapo/ui/native-select'
import { useState } from 'react'
import type { ThemePreference } from '../app/browser-preferences'
import { type Language, useI18n } from '../app/i18n'
import { useTheme } from '../app/theme-context'
import { ErrorNotice, Field } from './ui'

export function PreferenceControls() {
  const { language, setLanguage, t } = useI18n()
  const { theme, setTheme } = useTheme()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  return (
    <div className="preference-controls">
      <Field label={t('preferences.theme')}>
        <NativeSelect
          onChange={(event) => setTheme(event.target.value as ThemePreference)}
          value={theme}
        >
          <option value="system">{t('preferences.system')}</option>
          <option value="light">{t('preferences.light')}</option>
          <option value="dark">{t('preferences.dark')}</option>
        </NativeSelect>
      </Field>
      <Field label={t('language')}>
        <NativeSelect
          disabled={busy}
          onChange={(event) => {
            setBusy(true)
            setError(null)
            void setLanguage(event.target.value as Language)
              .catch(setError)
              .finally(() => setBusy(false))
          }}
          value={language}
        >
          <option value="es">Español</option>
          <option value="en">English</option>
          <option value="pt">Português</option>
        </NativeSelect>
      </Field>
      {error != null && (
        <div className="col-span-full">
          <ErrorNotice error={error} />
        </div>
      )}
    </div>
  )
}
