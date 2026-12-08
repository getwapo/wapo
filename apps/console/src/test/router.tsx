import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { createContext, type ReactNode, useContext, useState } from 'react'

const TestContent = createContext<ReactNode>(null)

function Content() {
  return useContext(TestContent)
}

/** Renders `children` inside a minimal in-memory TanStack router. */
export function TestRouter({
  children,
  path = '/',
}: {
  children: ReactNode
  path?: string
}) {
  const [router] = useState(() =>
    createRouter({
      routeTree: createRootRoute({ component: Content }),
      history: createMemoryHistory({ initialEntries: [path] }),
    }),
  )

  return (
    <TestContent.Provider value={children}>
      <RouterProvider router={router} />
    </TestContent.Provider>
  )
}
