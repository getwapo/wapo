// Starts the built console server (dist/server/index.mjs) with the
// defaults the deployment contract expects: PORT=8080, HOST=0.0.0.0.
process.env.PORT ||= '8080'
process.env.HOST ||= '0.0.0.0'

await import('../dist/server/index.mjs')
