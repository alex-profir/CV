# Contract: the build and the site

Amends the shell's, the Terminal's and the Terminal's programs' `contracts/site.md`.

## Files the build writes

| File | What | Precached |
|------|------|-----------|
| `assets/files-<hash>.js` | Files' bundle: one ES module, no import (research R1) | Yes |
| `assets/files-<hash>.css` | Its style sheet | Yes |
| `assets/picker-<hash>.js`, `assets/picker-<hash>.css` | The Playground's file dialogs (research R2) | Yes |
| `assets/specs-<hash>.json` | Every listed spec's text (research R10) | Yes |

## `#os`'s attributes

`data-files`, `data-files-style`, `data-picker`, `data-picker-style` and `data-spec-text`, each a
path on the site, beside the inspector's `data-requirements` and the Terminal's programs' `data-program`.

## Build checks

The build fails when:

- Files' or the picker's bundle is not one file, has an import, or holds React's own code.
- A spec in the spec list has empty or unreadable text (FILES-014).
- The `os` script is over its budget (TERM-070; research R1), or has a second file, as before.
- The `assets` worker count, which counts scripts missing from Vite's manifest, sees a script it
  wasn't told about: it is told the two bundles' names, as it was told the program bundle's.

## First load (FILES-006, FILES-071)

The site root requests nothing of `files-`, `picker-` or `specs-` before Files is opened, the
Playground's Open or Save As is used, or a spec's file is opened. The service worker's install
fetches them with the rest of `assets/` after the page has loaded.

## Vercel

No new route: every new file is under `assets/`, which `vercel.json` already serves.
