# Development

How the repository is laid out and checked. To build and run the site, see the
[README](../README.md#run-it-locally).

## Repository layout

| Path | What it holds |
|------|---------------|
| `packages/content` | The CV and site content |
| `packages/tokens` | The design tokens, the only place code reads design values from ([README](../packages/tokens/README.md)) |
| `packages/os-core` | The OS logic behind the shells |
| `packages/web` | The site: the pages, the two shells and the apps |
| `tools` | The project's own checks, and the [speckit-auto](../tools/speckit-auto/README.md) runner |
| `specs` | Each feature's spec, plan and tasks |
| `docs` | The vision, the backlog and this page |

## Checks

| Command | What it checks |
|---------|----------------|
| `npm run traceability` | Every requirement in an approved spec has a test that names it |
| `npm run content-check` | The CV content and where its facts may appear |
| `npm run token-check` | The generated tokens match their sources |
| `npm run typecheck` | The TypeScript types |
| `npm run test:fast` | The fast test suite |
| `npm run site-check` | Builds the site and checks it in a browser, including accessibility and Lighthouse |
| `npm test` | The full test suite |
| `npm run verify` | The quick checks and the tests of the areas a change touches. Add `-- --failed` to rerun only what failed |
| `npm run verify:feature` | A new feature's run before its pull request merges: every check and test but the site check's |
| `npm run signoff` | Signs off the commit a passing `verify:feature` ended on |

`npm run build`, `npm run site-check` and `npm test` need Chromium: run
`npx playwright install chromium` first. `npm run verify:feature` also needs Firefox and WebKit.

## What runs where

- **On every pull request**, CI runs the checks above `npm test`. All of them must pass to merge.
- **By hand**, `npm test` and `npm run verify:feature` run the rest of the tests.
- **On every push to `main`**, Vercel deploys the site.

## Releases

The version is in the root `package.json`, and Settings' About shows it with the commit the site was
built from. To release, set it with `npm version <version> --no-git-tag-version` in a pull request.
After the merge, tag that commit on `main` as `v<version>` and publish a GitHub release from the tag.
