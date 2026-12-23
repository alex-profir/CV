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
| `tools` | The project's own checks |
| `specs` | What the site must do: one file per area, such as `specs/terminal.md`, with a heading per requirement |
| `design` | Each signed design: wireframes, exports and the owner's review |
| `docs` | [The rules](rules.md), [the vision](vision.md), [the backlog](backlog.md), [the manual checks](manual-checks.md) still owed and this page |
| `docs/notes` | Why each area is built as it is: research, data models and contracts ([README](notes/README.md)) |

## Checks

| Command | What it checks |
|---------|----------------|
| `npm run traceability` | Every requirement that isn't planned or removed has a test that names it, and every ID in a test or `data-req` exists |
| `npm run content-check` | The CV content and where its facts may appear |
| `npm run token-check` | The generated tokens match their sources |
| `npm run design-check` | A change a visitor can see has a signed design, or says why it needs none |
| `npm run typecheck` | The TypeScript types |
| `npm run test:fast` | The fast test suite |
| `npm run site-check` | Builds the site and checks it in a browser, including accessibility and Lighthouse |
| `npm test` | The full test suite |
| `npm run verify` | The quick checks and the tests of the areas a change touches. Add `-- --failed` to rerun only what failed |
| `npm run verify:feature` | A new feature's run before its pull request merges: every check and test but the site check's |
| `npm run signoff` | Signs off the commit a passing `verify:feature` ended on |

`npm run build`, `npm run site-check` and `npm test` need Chromium: run
`npx playwright install chromium` first. `npm run verify:feature` also needs Firefox and WebKit.

## How work runs

Every change follows [the rules](rules.md). Work is planned and built with the skills of `asf`, a
Claude Code plugin, set up in `asf.config.yaml`:

1. `asf:start-ticket` turns a ticket into a plan, `work/<key>/plan.md`, on a new branch.
2. When a visitor will see the change, its design goes in `design/<key>/`. The owner signs it before
   approving the plan.
3. `asf:pickup` builds an approved plan, has it reviewed and opens the pull request.

`asf run` builds approved plans unattended. The checks need Node 26 first on `PATH`:

```bash
PATH="$(dirname "$(nvm which 26)"):$PATH" asf run <key>
```

`asf board` starts runs too, so start it the same way.

## What runs where

- **On every pull request**, CI runs the checks above `npm test`. All of them must pass to merge.
- **By hand**, `npm test` and `npm run verify:feature` run the rest of the tests.
- **On every push to `main`**, Vercel deploys the site.

## Releases

The version is in the root `package.json`, and Settings' About shows it with the commit the site was
built from. To release, set it with `npm version <version> --no-git-tag-version` in a pull request.
After the merge, tag that commit on `main` as `v<version>` and publish a GitHub release from the tag.
