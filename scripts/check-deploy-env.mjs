// Checks that every deploy recipe and the root .env.example reference exactly
// the variables declared in deploy/env.schema.json: no unknown variable, no
// variable on the wrong service, no missing required variable and no generated
// secret shorter or longer than the schema allows.
//
//   node scripts/check-deploy-env.mjs
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const NAME = /^[A-Z_][A-Z0-9_]*$/

export function loadSchema(root) {
  const schema = JSON.parse(
    readFileSync(join(root, 'deploy/env.schema.json'), 'utf8'),
  )

  return new Map(schema.variables.map((v) => [v.name, v]))
}

/** Keys of the [env] table of a fly.toml. */
export function tomlEnvKeys(text) {
  const keys = new Set()
  let inEnv = false

  for (const raw of text.split('\n')) {
    const line = raw.trim()

    if (line.startsWith('[')) {
      inEnv = line === '[env]'
    } else if (inEnv) {
      const m = /^([A-Z_][A-Z0-9_]*)\s*=/.exec(line)

      if (m) {
        keys.add(m[1])
      }
    }
  }

  return keys
}

/** Variables deploy/fly/deploy.sh sets, by service. */
export function flyScriptVars(text) {
  const out = { server: new Set(), console: new Set() }
  const re =
    /^\s*(put|put_missing|generate_missing)\s+(?:(server|console)\s+)?([A-Z_][A-Z0-9_]*)\b/gm

  for (const line of text.split('\n')) {
    // Several statements can share a line (if ...; then put ...; else put_missing ...; fi).
    for (const part of line.split(/;|\b(?:then|else)\b/)) {
      re.lastIndex = 0
      const m = re.exec(part)

      if (m) {
        out[m[1] === 'put' ? m[2] : 'server'].add(m[3])
      }
    }
  }

  // `fly mpg attach` sets DATABASE_URL unless --variable-name says otherwise.
  if (/fly mpg attach\b(?![^\n]*--variable-name)/.test(text)) {
    out.server.add('DATABASE_URL')
  }

  return out
}

/**
 * Minimal reader for the YAML subset used by our recipes: returns
 * { [service]: { image, preset, env: Map<key, value> } } for a `services:` map
 * and `{ [name]: { minLength, maxLength } }` for a top-level `variables:` map.
 */
export function readYamlRecipe(text) {
  const services = {}
  const variables = {}
  let section = null
  let current = null
  let block = null
  let blockIndent = 0

  for (const raw of text.split('\n')) {
    if (!raw.trim() || raw.trim().startsWith('#')) {
      continue
    }

    const indent = raw.length - raw.trimStart().length
    const line = raw.trim()
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)

    if (indent === 0) {
      section = kv ? kv[1] : null
      current = null
      block = null
      continue
    }

    if (!kv) {
      continue
    }

    const [, key, value] = kv

    if (section === 'variables') {
      if (indent === 2) {
        current = {}
        variables[key] = current
      } else if (current && (key === 'minLength' || key === 'maxLength')) {
        current[key] = Number(value)
      }

      continue
    }

    if (section !== 'services') {
      continue
    }

    if (indent === 2) {
      current = { env: new Map() }
      services[key] = current
      block = null
    } else if (current && indent === 4) {
      block = key === 'env' || key === 'environment' ? key : null
      blockIndent = indent

      if (key === 'image' || key === 'preset') {
        current[key] = unquote(value)
      }
    } else if (current && block && indent > blockIndent && NAME.test(key)) {
      current.env.set(key, unquote(value))
    }
  }

  return { services, variables }
}

function unquote(value) {
  return value.replace(/^(['"])(.*)\1$/, '$2')
}

/** Role of a recipe service: server, console or null (database, proxy). */
export function roleOf(name, service) {
  if (service.preset) {
    return null
  }

  if ((service.image ?? '').includes('/wapo-server:') || name === 'server') {
    return 'server'
  }

  if ((service.image ?? '').includes('/wapo-console:') || name === 'console') {
    return 'console'
  }

  return null
}

/** Names inside `<!-- env:<role> -->` ... `<!-- /env:<role> -->` Markdown blocks. */
export function markdownEnv(text) {
  const out = {}
  const re = /<!--\s*env:(\w+)\s*-->([\s\S]*?)<!--\s*\/env:\1\s*-->/g

  for (const [, role, body] of text.matchAll(re)) {
    out[role] ??= new Map()
    const vars = out[role]

    for (const row of body.matchAll(
      /^\|\s*`([A-Z_][A-Z0-9_]*)`\s*\|\s*([^|]*)\|/gm,
    )) {
      vars.set(row[1], row[2].trim().replace(/^`(.*)`$/, '$1'))
    }
  }

  return out
}

/** KEY=value lines of a dotenv file. */
export function dotenvKeys(text) {
  const keys = new Map()

  for (const m of text.matchAll(/^([A-Z_][A-Z0-9_]*)=(.*)$/gm)) {
    keys.set(m[1], m[2])
  }

  return keys
}

/** ${VAR}, ${VAR:-x} and ${VAR:?x} interpolations in a Compose file. */
export function composeInterpolations(text) {
  const all = new Set()
  const required = new Set()

  for (const m of text.matchAll(/\$\{([A-Z_][A-Z0-9_]*)(:?[-?])?/g)) {
    all.add(m[1])

    if (m[2]?.endsWith('?')) {
      required.add(m[1])
    }
  }

  return { all, required }
}

/** Lengths of platform-generated secrets: ${{secret(N)}} / ${{secret(N, "abc")}}. */
function secretLength(value) {
  const m = /\$\{\{\s*secret(?:\((\d+)?[^)]*\))?\s*\}\}/.exec(value ?? '')

  if (!m) {
    return null
  }

  return m[1] ? Number(m[1]) : 32
}

/**
 * Checks one recipe. `vars` maps role -> Map(name -> value|undefined).
 * Roles present in `vars` are the services the recipe deploys.
 */
export function checkVars(
  recipe,
  vars,
  schema,
  { requireRoles = Object.keys(vars) } = {},
) {
  const errors = []
  const warnings = []

  for (const [role, names] of Object.entries(vars)) {
    for (const [name, value] of names) {
      const spec = schema.get(name)

      if (!spec) {
        errors.push(
          `${recipe}: ${role} sets unknown variable ${name} (add it to deploy/env.schema.json)`,
        )
        continue
      }

      if (!spec.services.includes(role)) {
        errors.push(
          `${recipe}: ${name} belongs to ${spec.services.join('/')}, not ${role}`,
        )
      }

      if (spec.deprecated) {
        warnings.push(`${recipe}: ${name} is deprecated: ${spec.deprecated}`)
      }

      const length = secretLength(value)

      if (length != null && spec.minLength && length < spec.minLength) {
        errors.push(
          `${recipe}: ${name} secret(${length}) is shorter than ${spec.minLength}`,
        )
      }

      if (length != null && spec.maxLength && length > spec.maxLength) {
        errors.push(
          `${recipe}: ${name} secret(${length}) is longer than ${spec.maxLength}`,
        )
      }
    }
  }

  for (const role of requireRoles) {
    for (const spec of schema.values()) {
      if (
        spec.required &&
        spec.services.includes(role) &&
        !vars[role]?.has(spec.name)
      ) {
        errors.push(
          `${recipe}: ${role} is missing required variable ${spec.name}`,
        )
      }
    }
  }

  return { errors, warnings }
}

const asMap = (names) => new Map([...names].map((n) => [n, undefined]))

function read(root, path) {
  const file = join(root, path)

  if (!existsSync(file)) {
    throw new Error(`${path} not found`)
  }

  return readFileSync(file, 'utf8')
}

export function checkFly(root, schema) {
  const script = flyScriptVars(read(root, 'deploy/fly/deploy.sh'))
  const server = new Set([
    ...tomlEnvKeys(read(root, 'deploy/fly/fly.toml')),
    ...script.server,
  ])
  const consoleVars = new Set([
    ...tomlEnvKeys(read(root, 'deploy/fly/fly.console.toml')),
    ...script.console,
  ])

  return checkVars(
    'fly',
    { server: asMap(server), console: asMap(consoleVars) },
    schema,
  )
}

export function checkUnbroker(root, schema) {
  const { services, variables } = readYamlRecipe(
    read(root, 'deploy/unbroker/wapo/template.yaml'),
  )
  const vars = {}
  const errors = []

  for (const [name, service] of Object.entries(services)) {
    const role = roleOf(name, service)

    if (role) {
      vars[role] = service.env
    }
  }

  // Deploy-form rules must match the schema so the form refuses what the server would.
  for (const [name, rules] of Object.entries(variables)) {
    const spec = schema.get(name)

    if (!spec) {
      continue
    }

    for (const key of ['minLength', 'maxLength']) {
      if (spec[key] && rules[key] !== spec[key]) {
        errors.push(
          `unbroker: form variable ${name} ${key} must be ${spec[key]}`,
        )
      }
    }
  }

  const result = checkVars('unbroker', vars, schema)

  return { errors: [...errors, ...result.errors], warnings: result.warnings }
}

export function checkRailway(root, schema) {
  const text = read(root, 'deploy/railway/TEMPLATE.md')
  const tables = markdownEnv(text)
  const result = checkVars('railway', tables, schema)
  // The Raw Editor snippets must list the same variables and values as the tables.
  const tableVars = new Map(Object.values(tables).flatMap((vars) => [...vars]))
  const snippetVars = new Map()

  for (const [, body] of text.matchAll(/```env\n([\s\S]*?)```/g)) {
    for (const [name, value] of dotenvKeys(body)) {
      snippetVars.set(name, value)
    }
  }

  for (const [name, value] of tableVars) {
    const snippet = snippetVars.get(name)
    const expected = value.startsWith('_(') ? '' : value

    if (snippet === undefined) {
      result.errors.push(`railway: ${name} is missing from the env snippets`)
    } else if (snippet !== expected) {
      result.errors.push(`railway: ${name} differs between table and snippet`)
    }
  }

  for (const name of snippetVars.keys()) {
    if (!tableVars.has(name)) {
      result.errors.push(`railway: snippet sets ${name} but no table lists it`)
    }
  }

  return result
}

export function checkCompose(root, schema) {
  const composeText = read(root, 'deploy/compose/compose.prod.yaml')
  const { services } = readYamlRecipe(composeText)
  const vars = {}

  for (const [name, service] of Object.entries(services)) {
    const role = roleOf(name, service)

    if (role) {
      vars[role] = service.env
    }
  }

  const result = checkVars('compose', vars, schema)
  const envExample = dotenvKeys(read(root, 'deploy/compose/.env.example'))
  const { all, required } = composeInterpolations(composeText)

  for (const name of new Set([...all, ...envExample.keys()])) {
    if (!schema.has(name)) {
      result.errors.push(`compose: unknown variable ${name}`)
    }
  }

  for (const name of required) {
    if (!envExample.has(name)) {
      result.errors.push(`compose: .env.example lacks required ${name}`)
    }
  }

  for (const spec of schema.values()) {
    if (
      spec.required &&
      spec.services.includes('compose') &&
      !envExample.has(spec.name)
    ) {
      result.errors.push(`compose: .env.example lacks required ${spec.name}`)
    }
  }

  for (const name of envExample.keys()) {
    if (schema.has(name) && !all.has(name)) {
      result.errors.push(
        `compose: .env.example declares ${name} but compose.prod.yaml never uses it`,
      )
    }
  }

  return result
}

export function checkRootEnvExample(root, schema) {
  const keys = dotenvKeys(read(root, '.env.example'))
  const errors = []
  const warnings = []

  for (const name of keys.keys()) {
    const spec = schema.get(name)

    if (!spec) {
      errors.push(
        `.env.example: unknown variable ${name} (add it to deploy/env.schema.json)`,
      )
    } else if (spec.deprecated) {
      warnings.push(`.env.example: ${name} is deprecated: ${spec.deprecated}`)
    }
  }

  for (const spec of schema.values()) {
    if (
      spec.required &&
      spec.services.includes('server') &&
      !keys.has(spec.name)
    ) {
      errors.push(`.env.example: missing required server variable ${spec.name}`)
    }
  }

  return { errors, warnings }
}

export function runChecks(root) {
  const schema = loadSchema(root)
  const results = [
    checkFly,
    checkUnbroker,
    checkRailway,
    checkCompose,
    checkRootEnvExample,
  ].map((check) => {
    try {
      return check(root, schema)
    } catch (error) {
      return { errors: [`${check.name}: ${error.message}`], warnings: [] }
    }
  })

  return {
    errors: results.flatMap((r) => r.errors),
    warnings: results.flatMap((r) => r.warnings),
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const root = resolve(fileURLToPath(import.meta.url), '../..')
  const { errors, warnings } = runChecks(root)

  for (const warning of warnings) {
    console.warn(`warning: ${warning}`)
  }

  if (errors.length) {
    for (const error of errors) {
      console.error(`error: ${error}`)
    }

    process.exitCode = 1
  } else {
    console.log(
      'deploy env: fly, unbroker, railway, compose and .env.example match deploy/env.schema.json',
    )
  }
}
