import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@wapo/ui/tooltip'
import { BookOpen, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { TenantPicker } from './tenant-picker'
import { WapoLogo } from './wapo-logo'
import { WorkspaceNavigation } from './workspace-navigation'

export function WorkspaceSidebar({
  onSearch,
  onNavigate,
  collapsed = false,
  onCollapsedChange,
}: {
  onSearch: () => void
  onNavigate: () => void
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
}) {
  const { session } = useSession()
  const { t } = useI18n()
  const collapseLabel = collapsed
    ? t('expandNavigation')
    : t('collapseNavigation')

  return (
    <TooltipProvider delayDuration={250}>
      <div className="sidebar-brand-row">
        <Link
          aria-label="Wapo console"
          className="brand"
          to="/"
        >
          <WapoLogo className="brand-full" />
          <WapoLogo
            className="brand-compact"
            compact
          />
        </Link>
        {onCollapsedChange && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                aria-label={collapseLabel}
                className="sidebar-collapse-trigger"
                onClick={() => onCollapsedChange(!collapsed)}
                size="icon-sm"
                variant="ghost"
              >
                {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">{collapseLabel}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <TenantPicker />
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            className="navigation-search-trigger"
            onClick={onSearch}
            variant="outline"
          >
            <Search />
            <span>{t('search')}</span>
            <kbd>⌘K</kbd>
          </Button>
        </TooltipTrigger>
        {collapsed && (
          <TooltipContent side="right">{t('search')}</TooltipContent>
        )}
      </Tooltip>
      <WorkspaceNavigation
        collapsed={collapsed}
        onNavigate={onNavigate}
      />
      <div className="sidebar-bottom">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              asChild
              className="sidebar-docs text-muted-foreground"
              variant="ghost"
            >
              <a
                href={`${session?.url}/docs`}
                rel="noreferrer"
                target="_blank"
              >
                <BookOpen /> <span>{t('documentation')}</span>
              </a>
            </Button>
          </TooltipTrigger>
          {collapsed && (
            <TooltipContent side="right">{t('documentation')}</TooltipContent>
          )}
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}
