# Quickstart: validating Files

Prerequisites: Node 26 (`nvm use`), `npm ci`, Playwright's browsers. Run from the repository root.

## Automated

| Command | Proves |
|---------|--------|
| `npm run build` | The bundles are one file each, the spec text is complete, the `os` script is within budget ([contracts/site.md](contracts/site.md)) |
| `npm run test:fast` | The store, keeping, names, kinds and the Terminal's sync (`packages/web/test/files/unit/`) |
| `npx vitest run --project slow packages/web/test/files` | Files in both shells, in a browser |
| `npx vitest run --project slow packages/web/test/playground/files.test.ts packages/web/test/terminal/open-path.test.ts` | The Playground's files; `open` with paths |
| `npm run traceability` | Every `010-files-app-FR-###` has a test |
| `npm run site-check` | FR-070 to FR-072 on the built site: the `files` part, and Files' states in `offline`, `accessibility`, `keyboard` and `lighthouse` |
| `npm run verify:feature` | The feature's one full run (Constitution, merge requirements) |

## By hand (the screen-reader passes may be deferred, Constitution interim provision)

1. `npm run build && npm run serve`, open the site at 1440 × 900. Files is in the dock after the
   Playground; it opens at `~` listing what `ls ~` lists in the Terminal, in the same order.
2. Open `work`, then an employer's file: the CV comes to the front at that entry, its heading
   focused. Up: `~` with `work` selected.
3. Open `specs`, then `010-files-app`: the heading shows what `cat` shows, then this spec's text.
4. New Folder `notes`, New File in it, type, Save, rename, delete another; reload: all as left. In the
   Terminal, `ls ~/notes` and `cat` show the same. `echo hi > ~/hello.txt`: Files lists it at once.
5. A second tab: a change in one shows in the other within 2 seconds.
6. Playground: Save As `fizzbuzz.ts`; the title reads `~/fizzbuzz.ts`; type; ` · Unsaved changes`;
   reload: still unsaved; `ts-node fizzbuzz.ts` runs the saved text.
7. Reset my files: confirm; only the site's files remain, in every app; the Playground's code stays.
8. At 375 × 812: every action through Actions with taps; a `.ts` file shows read only with its line.
9. DevTools offline after one visit: steps 1 to 4 again, including a spec's text.
10. Private window: make a file; Files says it won't be kept.
