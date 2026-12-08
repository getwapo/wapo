import { expect, it } from 'vitest'
import { runtimeConfig, runtimeConfigScript } from './runtime-config'

it('serves only the API URL from the environment', () => {
  expect(
    runtimeConfig({
      WAPO_API_URL: 'https://api.example.com/',
      DATABASE_URL: 'postgres://secret',
    }),
  ).toEqual({ apiUrl: 'https://api.example.com' })
})

it('falls back to the local API', () => {
  expect(runtimeConfig({})).toEqual({ apiUrl: 'http://localhost:8080' })
  expect(runtimeConfig({ WAPO_API_URL: ' ' })).toEqual({
    apiUrl: 'http://localhost:8080',
  })
})

it('rejects values that are not http(s) URLs', () => {
  expect(() => runtimeConfig({ WAPO_API_URL: 'api.example.com' })).toThrow()
  expect(() => runtimeConfig({ WAPO_API_URL: 'javascript:alert(1)' })).toThrow()
})

it('renders a script that sets window.__WAPO_CONFIG__', () => {
  const script = runtimeConfigScript({
    WAPO_API_URL: 'https://api.example.com/</script>',
  })

  expect(script).not.toContain('</script>')
  new Function(script)()
  expect(window.__WAPO_CONFIG__).toEqual({
    apiUrl: 'https://api.example.com/</script>',
  })
})
