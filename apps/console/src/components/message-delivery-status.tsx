import { Check, CheckCheck, CircleAlert, Clock } from 'lucide-react'

export function MessageDeliveryStatus({
  status,
  reason = '',
}: {
  status: string
  reason?: string
}) {
  const state = {
    pending: { label: 'Enviando', Icon: Clock },
    sent: { label: 'Enviado', Icon: Check },
    delivered: { label: 'Entregado', Icon: CheckCheck },
    read: { label: 'Leído', Icon: CheckCheck },
    played: { label: 'Reproducido', Icon: CheckCheck },
    failed: { label: 'No enviado', Icon: CircleAlert },
  }[status] || { label: 'Estado sin confirmar', Icon: Clock }
  const label =
    status === 'failed' && reason ? `${state.label}: ${reason}` : state.label

  return (
    <span
      aria-label={label}
      className={`message-delivery-status ${status === 'read' || status === 'played' ? 'is-read' : status === 'failed' ? 'is-failed' : ''}`}
      role="img"
      title={label}
    >
      <state.Icon
        aria-hidden="true"
        size={13}
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}
