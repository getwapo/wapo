# Releases

Versions and changelogs are automated with
[Release Please](https://github.com/googleapis/release-please) from Conventional
Commits on `main`: `fix:` commits produce patches, `feat:` commits produce minor
releases, and a `!` or `BREAKING CHANGE:` footer produces a major release. Do not
bump versions by hand.

Release Please keeps one release PR per component (`release-please-config.json`):

| Component | Path           | Tag                 | Publishes                                                                   |
| --------- | -------------- | ------------------- | --------------------------------------------------------------------------- |
| `sdk`     | `packages/sdk` | `sdk-v<version>`    | `@nubea-ecomm/wapo-sdk` on npm (`publish-sdk.yml`)                          |
| `wapo`    | repository root, excluding the SDK | `wapo-v<version>` | `ghcr.io/getwapo/wapo-server` and `wapo-console` images (`publish-images.yml`) |

Merging a release PR creates the matching GitHub release and tag, which triggers
the publishing workflow.

## SDK

The release PR uses a fine-grained `RELEASE_PLEASE_TOKEN` limited to this
repository because the organization blocks PR creation by the default Actions
token. npm publication uses Trusted Publishing with automatic provenance and no
npm token. The workflow rejects tags that do not exactly match
`packages/sdk/package.json` or commits not contained in `main`.

## Images

`publish-images.yml` builds multi-architecture (`linux/amd64`, `linux/arm64`)
server and console images for each `wapo-v*` release and pushes them to GHCR. See
[Deployment](deployment.md) for how the images behave and how each platform recipe
uses them.
