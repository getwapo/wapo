import { Badge } from '@wapo/ui/badge'
import { logSources } from '../lib/logs'

export function LogSource({ source }: { source: string }) {
  const item = logSources.find((entry) => entry.id === source)

  return (
    <Badge
      className="gap-1.5 font-normal"
      variant="outline"
    >
      <span
        className={`size-1.5 rounded-full ${item?.color || 'bg-neutral-500'}`}
      />
      {item?.label || source}
    </Badge>
  )
}
