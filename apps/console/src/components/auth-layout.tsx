import { Link } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@wapo/ui/card'
import { type ReactNode, useId } from 'react'
import { AuthPreferences } from './auth-preferences'
import { WapoLogo } from './wapo-logo'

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
          aria-label="Wapo"
          className="login-brand"
          to="/"
        >
          <WapoLogo />
        </Link>
        <Card
          aria-labelledby={titleID}
          className="login-panel"
          role="region"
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
