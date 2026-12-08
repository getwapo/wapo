import assert from 'node:assert/strict'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  checkVars,
  composeInterpolations,
  flyScriptVars,
  markdownEnv,
  readYamlRecipe,
  runChecks,
  tomlEnvKeys,
} from './check-deploy-env.mjs'

const root = resolve(fileURLToPath(import.meta.url), '../..')
const schema = new Map(
  [
    { name: 'DATABASE_URL', services: ['server'], required: true },
    {
      name: 'ENCRYPTION_KEY',
      services: ['server'],
      required: true,
      minLength: 43,
    },
    { name: 'WAPO_API_URL', services: ['console'], required: true },
    {
      name: 'VITE_API_URL',
      services: ['console'],
      deprecated: 'use WAPO_API_URL',
    },
  ].map((v) => [v.name, v]),
)
const vars = (entries) => new Map(Object.entries(entries))

test('the repository recipes match the schema', () => {
  const { errors } = runChecks(root)

  assert.deepEqual(errors, [])
})

test('accepts a complete recipe', () => {
  const result = checkVars(
    'demo',
    {
      server: vars({ DATABASE_URL: 'x', ENCRYPTION_KEY: '${{secret(64)}}' }),
      console: vars({ WAPO_API_URL: 'x' }),
    },
    schema,
  )

  assert.deepEqual(result, { errors: [], warnings: [] })
})

test('rejects unknown, misplaced and missing variables', () => {
  const { errors } = checkVars(
    'demo',
    { server: vars({ DATABASE_URL: 'x', WAPO_API_URL: 'x', TYPO_KEY: 'x' }) },
    schema,
  )

  assert.match(errors.join('\n'), /unknown variable TYPO_KEY/)
  assert.match(errors.join('\n'), /WAPO_API_URL belongs to console, not server/)
  assert.match(errors.join('\n'), /missing required variable ENCRYPTION_KEY/)
})

test('rejects generated secrets shorter than the schema minimum', () => {
  const { errors } = checkVars(
    'demo',
    {
      server: vars({
        DATABASE_URL: 'x',
        ENCRYPTION_KEY: '${{secret(32, "abcdef")}}',
      }),
    },
    schema,
  )

  assert.match(
    errors.join('\n'),
    /ENCRYPTION_KEY secret\(32\) is shorter than 43/,
  )
})

test('warns about deprecated variables', () => {
  const { warnings } = checkVars(
    'demo',
    { console: vars({ WAPO_API_URL: 'x', VITE_API_URL: 'x' }) },
    schema,
  )

  assert.match(warnings.join('\n'), /VITE_API_URL is deprecated/)
})

test('reads fly.toml [env] and deploy.sh assignments', () => {
  assert.deepEqual(
    [
      ...tomlEnvKeys(
        'app = "x"\n[env]\n  A_B = "1"\n[processes]\n  app = ""\n',
      ),
    ],
    ['A_B'],
  )
  const script = flyScriptVars(
    [
      'put_missing DB_TLS_MODE off',
      'generate_missing ENCRYPTION_KEY random-hex-64',
      'if x; then put server PUBLIC_URL "$u"; else put_missing PUBLIC_URL "$u"; fi',
      'put console WAPO_API_URL "$API_URL"',
      'run fly mpg attach "$ID" --app "$APP"',
    ].join('\n'),
  )

  assert.deepEqual([...script.server].sort(), [
    'DATABASE_URL',
    'DB_TLS_MODE',
    'ENCRYPTION_KEY',
    'PUBLIC_URL',
  ])
  assert.deepEqual([...script.console], ['WAPO_API_URL'])
})

test('reads services, env and form rules from YAML recipes', () => {
  const { services, variables } = readYamlRecipe(
    [
      'variables:',
      '  ADMIN_PASSWORD:',
      '    minLength: 12',
      'services:',
      '  db:',
      '    preset: postgres',
      '    env:',
      '      POSTGRES_DB: wapo',
      '  server:',
      '    image: ghcr.io/getwapo/wapo-server:1.0.0',
      '    env:',
      "      DB_TLS_MODE: 'off'",
    ].join('\n'),
  )

  assert.equal(services.db.preset, 'postgres')
  assert.equal(services.server.env.get('DB_TLS_MODE'), 'off')
  assert.deepEqual(variables, { ADMIN_PASSWORD: { minLength: 12 } })
})

test('reads Markdown env tables and Compose interpolations', () => {
  const md =
    '<!-- env:server -->\n| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | x |\n<!-- /env:server -->'

  assert.equal(
    markdownEnv(md).server.get('DATABASE_URL'),
    '${{Postgres.DATABASE_URL}}',
  )
  const { all, required } = composeInterpolations(
    'a: ${A:?x}\nb: ${B:-1}\nc: ${C}',
  )

  assert.deepEqual([...all], ['A', 'B', 'C'])
  assert.deepEqual([...required], ['A'])
})

test('fails when a recipe drifts from the schema', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wapo-deploy-env-'))

  try {
    cpSync(join(root, 'deploy'), join(dir, 'deploy'), { recursive: true })
    cpSync(join(root, '.env.example'), join(dir, '.env.example'))
    const template = join(dir, 'deploy/unbroker/wapo/template.yaml')

    writeFileSync(
      template,
      readFileSync(template, 'utf8').replace(
        'ENCRYPTION_KEY: ${{secret(64)}}',
        'ENCRYPTON_KEY: x',
      ),
    )
    const { errors } = runChecks(dir)

    assert.match(
      errors.join('\n'),
      /unbroker: server sets unknown variable ENCRYPTON_KEY/,
    )
    assert.match(
      errors.join('\n'),
      /unbroker: server is missing required variable ENCRYPTION_KEY/,
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
