# Contract: Build and Output, Changes from the shell

The CV page's and the shell's [contracts/site.md](../../os-shell/contracts/site.md) still hold: the command
(`npm run build`), the output layout, the route table, the service worker and the root page. This
file lists what the Terminal adds.

## The spec list

- `packages/web/scripts/spec-list.ts` exports `readSpecList(root: string): SpecList` (data-model.md
  Spec list). It reads every `specs/<area>.md` under `root` with the traceability check's `parseSpec` and
  `requirementsOf`. It returns entries in file-name order, with the counts of active and planned
  requirements exactly as `npm run traceability` reads them.
- `specListPlugin()` in the same file is a Vite plugin. It resolves `virtual:cv-spec-list` to
  `export default <JSON of readSpecList(repository root)>` and adds every spec it read to
  the build's watch list. `vite.config.ts` and `vitest.config.ts` both register it.
- `src/apps/terminal/data.ts` is the only module that imports `virtual:cv-spec-list`. A
  `virtual-modules.d.ts` declares its type for `tsc`.
- The build fails with `site build failed: the spec list is empty` if `readSpecList` finds no spec.
  An empty list would mean the build ran from the wrong root.

## Output

> **Amended 2026-10-29** (research R34, R35, R40). The `os` script no longer holds everything the
> Terminal runs: the shell is a second script, loaded when the Terminal first opens (TERM-070).

| File | Change |
|------|--------|
| `assets/os-<hash>.js` | Holds the Terminal's interface, still one file with no import and no dynamic import but the Playground's (below). It creates the shell worker with `new Worker(new URL(…), { type: 'module' })` and loads nothing else. Gzipped, within 5% of its size before the amendment (TERM-070) |
| `assets/shell-<hash>.js` | New: the shell worker, one file with no import, about 1.34 MB, 368 KB gzip, 295 KB Brotli as built (just-bash alone: 1.26 MB, 343 KB, 274 KB); 1.58 MB, 448 KB, 361 KB on 2026-11-02, with the site's own `jq`. Loaded only when the Terminal first opens. Starts with a comment naming the license file |
| `assets/shell-licenses-<hash>.txt` | New: the name, version and license text of every package the worker bundles (research R40) |
| `assets/os-<hash>.css` | Holds the Terminal's and the pocket terminal's styles |
| `index.html` | Unchanged in structure. The dock and the home screen gain the Terminal's item, after the CV's. The Terminal isn't pre-rendered open. No preload of the shell |
| `sw.js` | Its precache list and version follow the files above, so the worker is stored after one visit (TERM-070). Its code changes as below |

`build-site.ts` fails the build when the `os` entry imports anything (as today), when the worker
isn't exactly one file with no import, or when the `os` script's gzipped size passes its budget:
142,646 bytes (gzip -9, before the amendment, re-measured with the Playground's interface; 113,581 at `a3f9532` with the inspector, and 108,962 before the inspector) plus 5%, `OS_BUDGET = 149_778` (research R34). Amended 2026-10-31 by the Playground: the base was 113,581 bytes and the budget 119,260.

> **Amended 2026-10-31 by the Playground.** The `os` script holds one `import()`: the Playground's
> loader opens the engine from `/playground/<hash>/`, an address computed when it runs, so it is no
> chunk and Vite's manifest doesn't list it (playground contracts/engine.md). Nothing else changes: the
> script holds no other `import()`, none with a written address, and no part of the shell, which it
> still starts only with `new Worker`. `build-site.ts` keeps its checks, which read the manifest
> and the shell's mark, and `test/build.test.ts` holds the count on the built script. At 492 KB,
> minified, the script nears Vite's 500 kB warning, whose advice to split it doesn't apply, so the
> client build turns that warning off; the gzip budget is its limit.

The license file and the worker's header comment are written by the worker build's
`scripts/shell-licenses.ts` plugin.

No new route, page or font file, and no other-site request. Budget for `/`, compressed: script
about 148 KB as built with the inspector and the Playground merged, within 5% of its 142,646 bytes (gzip -9) before the amendment (amended 2026-10-31 by the Playground: about 115 KB with the inspector, against 113,581); style sheet
about 12 KB and HTML about 16 KB, unchanged by the shell (TERM-001, TERM-070).

## Service worker (research R35, added 2026-10-29)

- `activate` deletes older caches only when no window client is open. Otherwise it keeps them,
  and records in its own cache, under `/__cv/kept`, each kept cache's name and the ids of the
  clients open at activation.
- `fetch` answers a request under `/assets/` from the current cache, then from a kept cache, then
  from the network.
- On `fetch`, `message` and `activate`, a kept cache is deleted once none of its recorded clients
  is open, and the record with it.
- Every cache is still one complete version (PAGE-039), and a new version still reloads nothing
  (SHELL-053).

## Tokens

`packages/tokens/penpot/tokens.json` gains the tokens of research R22, in the hand-written
export's form. The 2026-10-29 amendment adds research R42's, and the 2026-10-30 amendment
`color.vim-warning` (`{color.base.amber}`, research R52). `npm run token-output` regenerates `packages/tokens/src/tokens.generated.{css,ts}`.
`npm run token-check` passes with no exception (TERM-031).

## Fonts

`src/fonts/fonts.json` gains `"advance": 0.6` on the JetBrains Mono family (research R13). The
fonts check ignores the field. No font file changes.
