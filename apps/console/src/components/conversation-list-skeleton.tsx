import { Skeleton } from '@wapo/ui/skeleton'

export function ConversationListSkeleton({
  rows = 7,
  decorative = false,
}: {
  rows?: number
  decorative?: boolean
}) {
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: role is "status" whenever the label is set
    <div
      aria-busy={decorative ? undefined : true}
      aria-label={decorative ? undefined : 'Cargando conversaciones'}
      className="conversation-list-skeleton"
      role={decorative ? undefined : 'status'}
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          aria-hidden="true"
          className="conversation-preview conversation-preview-skeleton"
          key={index}
        >
          <Skeleton className="conversation-skeleton-avatar" />
          <div className="conversation-preview-body">
            <div className="conversation-preview-heading">
              <Skeleton
                className="conversation-skeleton-name"
                style={{ width: `${48 + (index % 3) * 8}%` }}
              />
              <Skeleton className="conversation-skeleton-time" />
            </div>
            <div className="conversation-preview-text">
              <Skeleton
                className="conversation-skeleton-preview"
                style={{ width: `${70 + (index % 2) * 15}%` }}
              />
            </div>
            <div className="conversation-meta">
              <Skeleton className="conversation-skeleton-assignee" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
