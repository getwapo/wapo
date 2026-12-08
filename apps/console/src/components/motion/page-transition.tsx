import { m } from 'motion/react'
import type { ReactNode } from 'react'

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <m.div
      animate={{ opacity: 1, y: 0 }}
      data-page-transition
      initial={{ opacity: 0, y: 7 }}
      transition={{ duration: 0.24 }}
    >
      {children}
    </m.div>
  )
}
