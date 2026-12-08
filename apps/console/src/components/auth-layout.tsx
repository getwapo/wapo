import { Link } from '@tanstack/react-router'
import { useId, type ReactNode } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@wapo/ui/card'
import { WapoLogo } from './wapo-logo'
import { AuthPreferences } from './auth-preferences'

export function AuthLayout({
  title,
  description,
  children,
  footer,
  secondary,
}: {
  title: string
  description: ReactNode
  children: ReactNode
  footer?: ReactNode
  secondary?: ReactNode
}) {
  const titleID = useId()

  return (
    <main className="login">
      <AuthPreferences />
      <div className="login-content">
        <Link
          className="login-brand"
          to="/"
          aria-label="Wapo"
        >
          <WapoLogo />
        </Link>
        <Card
          className="login-panel"
          role="region"
          aria-labelledby={titleID}
        >
          <CardHeader>
            <h1 id={titleID}>{title}</h1>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="login-card-content">{children}</CardContent>
          {footer && <CardFooter className="login-footer">{footer}</CardFooter>}
        </Card>
        {secondary && <div className="login-secondary">{secondary}</div>}
      </div>
    </main>
  )
}
