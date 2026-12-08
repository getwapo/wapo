import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@wapo/ui/collapsible'
import { Separator } from '@wapo/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@wapo/ui/tooltip'
import { ChevronRight } from 'lucide-react'
import { m } from 'motion/react'
import { useId } from 'react'
import { useI18n } from '../app/i18n'
import {
  navigation,
  navigationGroups,
  navigationLabel,
} from '../app/navigation'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'

export function WorkspaceNavigation({
  onNavigate,
  collapsed = false,
}: {
  onNavigate: () => void
  collapsed?: boolean
}) {
  const layoutId = useId()
  const { session } = useSession()
  const { t } = useI18n()
  const visible = navigation.filter((item) =>
    permissions(session).canVisit(item.to),
  )

  function links(group: string) {
    return visible
      .filter((item) => item.group === group)
      .map((item) => (
        <Link
          activeOptions={{ exact: item.to === '/', includeSearch: false }}
          key={item.to}
          onClick={onNavigate}
          to={item.to}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <m.span
                  aria-hidden="true"
                  className="nav-active-surface"
                  layoutId={layoutId}
                  transition={{ type: 'spring', stiffness: 460, damping: 40 }}
                />
              )}
              <item.icon
                size={16}
                strokeWidth={1.7}
              />
              <span className="nav-item-label">{navigationLabel(item, t)}</span>
            </>
          )}
        </Link>
      ))
  }

  if (collapsed) {
    return (
      <nav
        aria-label="Navegación principal"
        className="workspace-nav collapsed-nav"
      >
        <div className="nav-group">
          {visible.map((item) => (
            <Tooltip key={item.to}>
              <TooltipTrigger asChild>
                <Link
                  activeOptions={{
                    exact: item.to === '/',
                    includeSearch: false,
                  }}
                  onClick={onNavigate}
                  to={item.to}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="nav-active-surface"
                        />
                      )}
                      <item.icon
                        size={17}
                        strokeWidth={1.7}
                      />
                      <span className="sr-only">
                        {navigationLabel(item, t)}
                      </span>
                    </>
                  )}
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">
                {navigationLabel(item, t)}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </nav>
    )
  }

  return (
    <nav
      aria-label={t('primaryNavigation')}
      className="workspace-nav"
    >
      <div className="nav-group">{links('main')}</div>
      <Separator />
      {navigationGroups.map((group) => (
        <Collapsible
          className="nav-section"
          defaultOpen
          key={group.key}
        >
          <CollapsibleTrigger asChild>
            <Button
              className="nav-section-trigger group"
              variant="ghost"
            >
              <group.icon />
              <span>{t(group.key)}</span>
              <ChevronRight className="ml-auto transition-transform group-data-[state=open]:rotate-90" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="nav-group nav-children">{links(group.key)}</div>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </nav>
  )
}
