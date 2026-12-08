import { createRootRoute } from '@tanstack/react-router'
import { RootComponent, RootDocument } from '../app/root-layout'
import { validateSearch } from '../app/route-access'

export const Route = createRootRoute({
  validateSearch,
  head: () => ({
    meta: [
      { charSet: 'UTF-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
      { name: 'theme-color', content: '#171717' },
      { title: 'Wapo' },
    ],
    links: [
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon.png' },
      { rel: 'apple-touch-icon', href: '/favicon-512.png' },
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
})
