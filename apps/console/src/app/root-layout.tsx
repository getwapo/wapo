import geist400 from '@fontsource/geist/latin-400.css?url'
import geist500 from '@fontsource/geist/latin-500.css?url'
import geist600 from '@fontsource/geist/latin-600.css?url'
import {
  HeadContent,
  Navigate,
  Outlet,
  Scripts,
  useLocation,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { MotionProvider } from '../components/motion/motion-provider'
import { ProfileRouteDialog } from '../components/profile-route-dialog'
import { CreateProjectPage } from '../pages/create-project-page'
import { LoginPage } from '../pages/login-page'
import appCss from '../styles/index.css?url'
import { assetRecoveryScript, themeScript } from './document-scripts'
import { I18nProvider } from './i18n-provider'
import { legacyHashRedirectScript } from './legacy-hash'
import { publicPaths } from './route-access'
import { useSession } from './session-context'
import { SessionProvider } from './session-provider'
import { ThemeProvider } from './theme-provider'

// Rendered as plain <link> elements after the startup scripts (not through
// head(), where React hoists them first) so the asset recovery listener is
// already installed when a stylesheet fails to load.
const stylesheets = [geist400, geist500, geist600, appCss]

export function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: legacyHashRedirectScript }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: assetRecoveryScript }} />
        {/* Served by the console server from WAPO_API_URL; blocking on purpose
            so window.__WAPO_CONFIG__ exists before the app bundle runs. */}
        <script src="/runtime-config.js" />
        {stylesheets.map((href) => (
          <link
            href={href}
            key={href}
            rel="stylesheet"
          />
        ))}
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

export function RootComponent() {
  return (
    <MotionProvider>
      <ThemeProvider>
        <SessionProvider>
          <I18nProvider>
            <SessionGate />
            <ProfileRouteDialog />
          </I18nProvider>
        </SessionProvider>
      </ThemeProvider>
    </MotionProvider>
  )
}

/**
 * Same gating the console always had: public auth flows render on their own,
 * every other path shows the login form (keeping the URL) until there is a
 * session, and a user without a project is asked to create one first.
 */
function SessionGate() {
  const { session } = useSession()
  const { pathname } = useLocation()

  if (publicPaths.includes(pathname)) {
    return <Outlet />
  }

  if (!session) {
    return <LoginPage />
  }

  if (pathname === '/account-security') {
    return (
      <Navigate
        replace
        search={{ profile: 'security' }}
        to="/"
      />
    )
  }

  if (session.user && !session.tenantId && pathname !== '/tenants') {
    return <CreateProjectPage />
  }

  return <Outlet />
}
