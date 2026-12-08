import type { LogEntry } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@wapo/ui/table'
import { AlertTriangle, Pause, Play, RefreshCw, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useI18n } from '../app/i18n'
import { LogDetail } from '../components/log-detail'
import { LogSource } from '../components/log-presentation'
import {
  Empty,
  ErrorNotice,
  Loading,
  LoadMore,
  PageHeader,
} from '../components/ui'
import { usePaged } from '../hooks/use-paged'
import { currentLocale } from '../lib/locale'
import { logSources, logStatus } from '../lib/logs'

export function EventsPage() {
  const { t } = useI18n()
  const [source, setSource] = useState('')
  const [range, setRange] = useState('24h')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [errors, setErrors] = useState(false)
  const [live, setLive] = useState(true)
  const [selected, setSelected] = useState<LogEntry | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 300)

    return () => clearTimeout(timer)
  }, [search])
  const params = new URLSearchParams({ range })

  if (source) {
    params.set('source', source)
  }

  if (query) {
    params.set('search', query)
  }

  if (errors) {
    params.set('errors_only', 'true')
  }

  const logs = usePaged<LogEntry>(`/v1/logs?${params}`, live)
  const entries = [
    ...new Map(logs.items.map((item) => [item.id, item])).values(),
  ]

  return (
    <>
      <PageHeader
        action={
          <div className="flex gap-2">
            <Button
              aria-pressed={live}
              onClick={() => setLive(!live)}
              size="sm"
              variant="outline"
            >
              {live ? <Pause /> : <Play />}
              {live ? 'Pausar' : 'Reanudar'}
            </Button>
            <Button
              aria-label="Actualizar registros"
              disabled={logs.isFetching}
              onClick={() => void logs.refetch()}
              size="icon-sm"
              variant="outline"
            >
              <RefreshCw className={logs.isFetching ? 'animate-spin' : ''} />
            </Button>
          </div>
        }
        description={t('events.description')}
        readOnlyAction
        title="Observabilidad"
      />
      {/* biome-ignore lint/a11y/useSemanticElements: a group of toggle buttons, not a form <fieldset> */}
      <div
        aria-label="Origen de registros"
        className="mb-4 flex flex-wrap gap-2"
        role="group"
      >
        {logSources.map((item) => (
          <Button
            aria-pressed={source === item.id}
            key={item.id}
            onClick={() => setSource(item.id)}
            size="sm"
            variant={source === item.id ? 'secondary' : 'outline'}
          >
            {item.color && (
              <span className={`size-2 rounded-full ${item.color}`} />
            )}
            {item.label}
          </Button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            aria-label={t('events.search')}
            className="pl-9"
            maxLength={200}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('events.searchPlaceholder')}
            value={search}
          />
        </div>
        <div className="w-40">
          <NativeSelect
            aria-label={t('events.period')}
            onChange={(event) => setRange(event.target.value)}
            value={range}
          >
            <option value="1h">{t('events.lastHour')}</option>
            <option value="24h">{t('events.last24Hours')}</option>
            <option value="7d">{t('events.last7Days')}</option>
            <option value="30d">{t('events.last30Days')}</option>
          </NativeSelect>
        </div>
        <Button
          aria-pressed={errors}
          onClick={() => setErrors(!errors)}
          variant={errors ? 'secondary' : 'outline'}
        >
          <AlertTriangle />
          {t('events.onlyErrors')}
        </Button>
      </div>
      <ErrorNotice error={logs.error} />
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-44">{t('events.time')}</TableHead>
              <TableHead className="w-28">{t('events.source')}</TableHead>
              <TableHead>{t('events.summary')}</TableHead>
              <TableHead>{t('events.detail')}</TableHead>
              <TableHead className="w-28">{t('events.duration')}</TableHead>
              <TableHead className="w-28 text-right">
                {t('common.status')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow
                className="cursor-pointer"
                key={entry.id}
                onClick={() => setSelected(entry)}
              >
                <TableCell className="whitespace-nowrap font-mono text-muted-foreground text-xs">
                  {new Date(entry.created_at).toLocaleString(currentLocale(), {
                    month: 'short',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </TableCell>
                <TableCell>
                  <LogSource source={entry.source} />
                </TableCell>
                <TableCell>
                  <button
                    className="max-w-96 truncate text-left font-medium text-foreground text-sm hover:underline"
                    onClick={(event) => {
                      event.stopPropagation()
                      setSelected(entry)
                    }}
                    type="button"
                  >
                    {entry.summary}
                  </button>
                </TableCell>
                <TableCell>
                  <span
                    className="block max-w-80 truncate text-muted-foreground text-xs"
                    title={entry.details}
                  >
                    {entry.details || '-'}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-muted-foreground text-xs">
                  {entry.duration_ms === null
                    ? '-'
                    : `${entry.duration_ms.toFixed(1)} ms`}
                </TableCell>
                <TableCell
                  className={`whitespace-nowrap text-right font-mono text-xs ${entry.is_error ? 'text-destructive' : 'text-muted-foreground'}`}
                >
                  {logStatus(entry)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {logs.isLoading && <Loading variant="table" />}
        {!(logs.isLoading || logs.error || entries.length) && (
          <Empty title={t('events.none')}>{t('noResults')}</Empty>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between text-muted-foreground text-xs">
        <span>{entries.length} registros cargados</span>
        <span>{live ? t('events.live') : t('events.paused')}</span>
      </div>
      <LoadMore
        available={logs.hasNextPage}
        busy={logs.isFetchingNextPage}
        load={() => void logs.fetchNextPage()}
      />
      {selected && (
        <LogDetail
          entry={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  )
}
