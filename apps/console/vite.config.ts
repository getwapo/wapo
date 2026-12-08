import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'

const vendorChunks = [
  ['vendor-charts', ['recharts']],
  ['vendor-ui', ['radix-ui', 'cmdk']],
  ['vendor-icons', ['lucide-react']],
  ['vendor-motion', ['motion']],
  ['vendor-data', ['@tanstack/react-query']],
  ['vendor-react', ['react', 'react-dom']],
] as const

function manualChunks(id: string) {
  if (!id.includes('/node_modules/')) {
    return
  }

  for (const [chunk, packages] of vendorChunks) {
    if (packages.some((name) => id.includes(`/node_modules/${name}/`))) {
      return chunk
    }
  }
}

export default defineConfig({
  // The console reads no build-time environment: the API URL is served at
  // runtime by /runtime-config.js. Pointing envDir at this app keeps stray
  // VITE_* values from the repository .env out of the client bundle.
  envDir: new URL('.', import.meta.url).pathname,
  plugins: [
    tailwindcss(),
    tanstackStart({
      router: { quoteStyle: 'single', semicolons: false },
    }),
    nitro({
      preset: 'node-server',
      // dist/ is already ignored by git, lint, formatting, Docker and Turbo.
      output: { dir: 'dist' },
      errorHandler: './src/server/error-handler.ts',
      handlers: [
        {
          route: '/**',
          middleware: true,
          handler: './src/server/cache-headers.ts',
        },
      ],
    }),
    react(),
  ],
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
      '@nubea-ecomm/wapo-sdk': new URL(
        '../../packages/sdk/src/index.ts',
        import.meta.url,
      ).pathname,
    },
  },
  environments: {
    client: {
      build: {
        rollupOptions: {
          output: {
            manualChunks,
          },
        },
      },
    },
  },
  server: { port: 5173 },
})
