import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@wapo/ui/dialog'
import { cn } from '@wapo/ui/lib/utils'
import type { ReactNode } from 'react'

export function FormDialog({
  title,
  description,
  onClose,
  children,
  contentClassName,
}: {
  title: ReactNode
  description?: string
  onClose: () => void
  children: ReactNode
  contentClassName?: string
}) {
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      open
    >
      <DialogContent
        aria-describedby={undefined}
        className={cn(
          'max-h-[90dvh] overflow-y-auto sm:max-w-xl',
          contentClassName,
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}
