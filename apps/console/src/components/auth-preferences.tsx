import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@wapo/ui/dropdown-menu'
import { Globe, Monitor, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import type { ThemePreference } from '../app/browser-preferences'
import { type Language, useI18n } from '../app/i18n'
import { useTheme } from '../app/theme-context'
import { ErrorNotice } from './ui'

export function AuthPreferences() {
  const { t, language, setLanguage } = useI18n()
  const { theme, setTheme } = useTheme()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const ThemeIcon = theme === 'system' ? Monitor : theme === 'dark' ? Moon : Sun

  return (
    // biome-ignore lint/a11y/useSemanticElements: a group of menu triggers, not a form <fieldset>
    <div
      aria-label={t('preferences.title')}
      className="auth-preferences"
      role="group"
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={t('preferences.theme')}
            className="auth-preference-trigger"
            title={t('preferences.theme')}
            type="button"
          >
            <ThemeIcon aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-40"
        >
          <DropdownMenuLabel>{t('preferences.theme')}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            onValueChange={(value) => setTheme(value as ThemePreference)}
            value={theme}
          >
            <DropdownMenuRadioItem value="system">
              <Monitor />
              {t('preferences.system')}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light">
              <Sun />
              {t('preferences.light')}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
              <Moon />
              {t('preferences.dark')}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={t('language')}
            className="auth-preference-trigger"
            disabled={busy}
            title={t('language')}
            type="button"
          >
            <Globe aria-hidden="true" />
            <span>{language.toUpperCase()}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-40"
        >
          <DropdownMenuLabel>{t('language')}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            onValueChange={(value) => {
              setBusy(true)
              setError(null)
              void setLanguage(value as Language)
                .catch(setError)
                .finally(() => setBusy(false))
            }}
            value={language}
          >
            <DropdownMenuRadioItem value="es">Español</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="pt">Português</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {error != null && (
        <div className="auth-preference-error">
          <ErrorNotice error={error} />
        </div>
      )}
    </div>
  )
}
