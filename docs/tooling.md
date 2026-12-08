# JavaScript tooling

Wapo formats and lints TypeScript, JavaScript, CSS and JSON with
[Biome](https://biomejs.dev) through the [Ultracite](https://ultracite.ai)
presets. [oxlint](https://oxc.rs) runs the React rules Biome does not have. Go
code in `apps/server` stays on `gofmt` and golangci-lint (`make lint-go`).

| Tool | Config | Owns |
| --- | --- | --- |
| Biome + Ultracite | `biome.jsonc` | Formatting, import and attribute sorting, general lint rules, unused variables and imports |
| oxlint | `.oxlintrc.json` | React hooks and React Compiler rules, `only-export-components`, blank lines between statements |

```bash
bun run check   # ultracite check + oxlint --deny-warnings; CI runs this
bun run fix     # ultracite fix: formats and applies safe fixes
```

Every rule is an error, so `bun run check` fails on any diagnostic. Unsafe
Biome fixes are never applied in bulk. Some of them change runtime behavior or
break types in this codebase.

The React rules in oxlint cover `apps/console/src` and `packages/ui/src`.
`padding-line-between-statements` runs through oxlint's experimental JS plugin
support (`@stylistic/eslint-plugin`).

## Formatting

The formatter keeps the style of the old Prettier config: single quotes, no
semicolons, trailing commas, an 80-column limit, and one JSX attribute per line
when an element breaks.

`.astro` files are linted but not formatted, because Biome's Astro formatter is
still partial and changes whitespace-sensitive markup. Format them by hand.

Biome sorts CSS declarations (`useSortedProperties`) and keeps each shorthand
ahead of its longhands, so the cascade within a rule does not change.

## Not covered

- `apps/server/**`: Go, plus static HTML/CSS/JS embedded in the binary.
- `deploy/**`, `.github/**`: YAML, TOML and schema-driven JSON for external
  tools. Biome does not format YAML or TOML.
- Generated files: `routeTree.gen.ts`, `.tanstack`, `dist`, `.turbo`,
  `bun.lock`, and anything in `.gitignore` (including `packages/docs/vendor`).
- Markdown and YAML are not formatted.

## Disabled rules and suppressions

Each rule turned off in `biome.jsonc` has a comment explaining why. Keep it
that way: when you turn a rule off, say why next to it. To measure a rule that
is off, run `bunx biome lint --only=<group>/<rule>`.

For a single intentional exception, put
`// biome-ignore lint/<group>/<rule>: <reason>` on the line directly above the
one the diagnostic points to. Inside a JSX opening tag, that means directly
above the offending attribute.

## Editor

`.vscode/` recommends the Biome and oxc extensions and formats on save with
Biome (except `.astro`).
