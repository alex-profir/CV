# Data Model: The Requirement Inspector

The inspector's entities, as the code holds them.
Types are TypeScript, as in the shell's and the Terminal's data models.

## Requirement data (built)

What the build gathers. It is written to `assets/requirements-<hash>.json` and is the only thing the spec
view reads from the repository. [contracts/requirement-data.md](contracts/requirement-data.md)
sets the file and the reader.

```ts
type RequirementData = {
  // The version the site was built from (INSPECT-010, INSPECT-014).
  version: { commit: string; dirty: boolean };
  // Every spec that at least one view lists a requirement of, by area.
  specs: SpecRecord[];
  // Every requirement any view lists, by ID.
  requirements: Record<string, RequirementRecord>;
  // What each view carries: 'shell' for About this site's view, then each app by its id.
  // IDs, sorted by the spec's area, then ID.
  views: Record<string, string[]>;
};

type SpecRecord = {
  area: string;           // 'cv-page', the spec's file name
  title: string;          // 'The CV page'
  file: string;           // 'specs/cv-page.md'
  active: number;         // active requirements in the spec (removed and planned ones not counted)
  planned: number;        // requirements that aren't built yet
};

type RequirementRecord = {
  id: string;             // 'PAGE-001'
  area: string;           // 'cv-page'
  planned: boolean;       // not built yet
  line: number;           // the line of its heading, in SpecRecord.file
  text: Inline[];         // its text, parsed (R7)
  tests: TestReference[]; // in file order, then line order
};

type TestReference = {
  name: string;           // the test's own title, as written
  file: string;           // 'packages/web/test/content.test.tsx'
  line: number;
};
```

### Inline

A requirement's text as a tree, never markup (research R7).

```ts
type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'strong' | 'em' | 's'; children: Inline[] }
  | { kind: 'link'; href: string; children: Inline[] }        // http or https only
  | { kind: 'file'; path: string; children: Inline[] }        // a repository path, from the root
  | { kind: 'ref'; area: string; id: string; line: number };
```

`ref.id` is the reference as written, such as `SHELL-013`. `ref.line` is the referenced
requirement's line, so the link needs no lookup.

### Validation rules

| Rule | Source |
|------|--------|
| Every ID in `views` has a record in `requirements`, and every record is in at least one view | INSPECT-006, INSPECT-012 |
| Every record's `area` has a `SpecRecord` | INSPECT-006 |
| Active and planned requirements have records; a removed requirement has none | TRACE-017 |
| `views[app]` holds each ID once, sorted by area then ID | INSPECT-006 |
| `views.shell` and each app's list are what research R5's walker reads, and nothing else | INSPECT-006, INSPECT-011 |
| A record's `tests` are exactly the traceability check's counting tests that name its ID | INSPECT-008 |
| `active` less the active ones a view lists is the count the view's group shows | INSPECT-006 |
| Every `file` is a repository-relative path with `/` separators; nothing else from the machine (no absolute path, user name or environment value) | INSPECT-014 |
| The build fails if a view holds an ID that no spec defines or that is removed, or if the commit can't be read | INSPECT-010, INSPECT-013 |

An unknown ID can't happen in a mergeable pull request, because the traceability check
rejects unknown and removed references first. The build checks anyway, so a
local build never shows a broken view.

### Where each part comes from

| Field | Read from | With |
|-------|-----------|------|
| `version` | Git, at the repository root | `scripts/requirements/version.ts` (R8) |
| `SpecRecord`, `RequirementRecord` ID, line and `planned` | `specs/<area>.md` | The traceability check's `parseSpec`, `requirementsOf` (R6) |
| `RequirementRecord.text` | the requirement's lines | The traceability check's `requirementText`, then `scripts/requirements/inline.ts` (R6, R7) |
| `RequirementRecord.tests` | every test file the traceability check reads | The traceability check's `readTestFile` with `TestNode.title` and `location`, and `coverageOf`'s rule (R6) |
| `views` | `packages/web/src` | `scripts/requirements/carried.ts`, with the traceability check's `readUiFile` (R5) |

## Carried requirements (built, not shipped)

The walker's result, before records are made. Tests read it.

```ts
type Carried = {
  // Each view's IDs, unsorted, as found.
  views: Map<string, Set<string>>;          // 'shell' and each app id
  // The modules each view reaches, repository-relative, for the bundler comparison (R5).
  modules: Map<string, Set<string>>;
  // Each app's content root.
  roots: Map<string, string>;               // 'cv' → 'packages/web/src/apps/cv/CvApp.tsx'
};
```

## OS state additions (`@cv/os-core`)

[contracts/shell.md](contracts/shell.md) gives the full contract.

```ts
type OsState = {
  // the shell's and the Terminal's fields, unchanged, and:
  // The views showing their specs, with the app's scroll position to restore (INSPECT-003, INSPECT-004).
  specs: Partial<Record<ViewId, { appScroll: number }>>;
};

type OsAction =
  // the shell's and the Terminal's actions, and:
  | { type: 'showSpecs'; view: ViewId; appScroll: number }
  | { type: 'showApp'; view: ViewId };

type FocusTarget =
  // the shell's targets, and:
  | { kind: 'spec-heading'; view: ViewId }
  | { kind: 'show-specs'; view: ViewId };
```

### State transitions

```text
                 showSpecs (view open)
   showing app  ─────────────────────▶  showing specs
       ▲   ▲                                │   │
       │   └──────────── showApp ───────────┘   │
       │                                        │
       └─────────────── close ─────────────────┘   (entry removed; next open shows the app)

   showing specs ── minimize, restore, maximize, move, resize, open, focus,
                    mobileHome, mobileOpen, shellChanged ──▶ showing specs
```

| Action | Effect on `specs` | Effects |
|--------|-------------------|---------|
| `showSpecs { view, appScroll }` | Adds `view` with `appScroll`, if `view` is open and not already showing specs | Desktop: the window comes to the front, focused. Focus: `spec-heading` |
| `showApp { view }` | Removes `view`, if present | Desktop: the window comes to the front, focused. Focus: `show-specs` |
| `close { view }` | Removes `view` | The shell's |
| `open { view }` on desktop, when it creates a new window | Removes `view`, so an app opened afresh shows the app (INSPECT-004). Possible only for a view shown on mobile before a shell switch | The shell's |
| Any other | None | The shell's and the Terminal's |

On mobile an app stays open in the visit after Home (SHELL-034), so an entry outlives
`mobile.open`. That is why no invariant ties `specs` to the open windows or view; the reducer tests
cover each row instead.

## The loader (browser)

`src/inspector/data.ts` holds the visit's requirement data:

```ts
type RequirementsState =
  | { status: 'idle' }                                  // before the shell is ready
  | { status: 'loading'; promise: Promise<void> }
  | { status: 'ready'; data: RequirementData }
  | { status: 'failed' };                               // retried on the next "Show specs"
```

Read with `useSyncExternalStore`, like the Terminal's session store. Started once, when `#os` gains
`data-ready` (R9). Never written to storage.

## The spec view (browser)

What the view derives from the data for one view id, in `src/inspector/derive.ts`, so the site
check and the component group the same way:

```ts
type SpecGroup = {
  spec: SpecRecord;
  requirements: RequirementRecord[];   // ID order
  notShown: number;                    // spec.active less the active ones listed
};

type SpecViewModel = {
  view: ViewId;                        // 'cv', 'terminal', 'about'
  title: string;                       // 'CV', 'Terminal', 'the shell'
  groups: SpecGroup[];                 // by area
  total: number;                       // requirements listed
  version: { commit: string; short: string; dirty: boolean };
};
```

`about` reads `views.shell`. An app id missing from `views` (data from another version, R9) gives
no groups.

## Site text

Added to `src/site-text.ts` under `inspector`, from the design's Site text table, with `fill`
patterns for `[app]`, `[n]` and `[commit]`. Every string is English and holds no CV fact (INSPECT-009,
SHELL-043).

| Key | Text (the design's) |
|-----|---------------------|
| `show`, `showShort`, `showName` | `Show specs`, `Specs`, `Show specs for {view}` |
| `back` | `Back to {view}` |
| `windowTitle`, `headerSuffix`, `pageTitle` | `{view} · Specs`, `Specs`, the window title then the shell's ` – {site}` |
| `region`, `heading`, `shellName` | `{view} specs`, `Specs for {view}`, `the shell` |
| `ledeApp`, `ledeShell` | The two ledes of the design's Site text table |
| `requirements`, `specs` | `{n} requirements` / `1 requirement`, `{n} specs` / `1 spec` |
| `builtFrom` | `built from` |
| `notShown` | `{n} more requirements in this spec aren't shown here` / `1 more requirement in this spec isn't shown here` |
| `openSpec`, `planned` | `Open the spec`, `{n} planned` |
| `inTheSpec`, `tests`, `testsCount`, `noTests` | `In the spec, line {line}`, `Tests`, `Tests, {n}`, `No test covers this yet.` |
| `whatsThis` | The button and heading `What's this?`, its two paragraphs, the chain's five labels and its spoken form, `The site's repository on GitHub` |
| `offline`, `uncommitted` | The two notes, the second with `{commit}` |

## Check results (site check)

The `inspector` part's problem types ([contracts/cli.md](contracts/cli.md)):

| Type | Means |
|------|-------|
| `missing-requirement` | A requirement the view's app or the shell carries isn't listed |
| `extra-requirement` | The view lists a requirement its app or the shell doesn't carry |
| `out-of-order` | Groups or requirements aren't in area and ID order |
| `wrong-count` | A group's "more requirements" count, or its absence, is wrong |
| `text-mismatch` | A requirement's text differs from its spec |
| `tests-mismatch` | A requirement's tests differ from the traceability check's counting tests |
| `link-mismatch` | A spec, test or commit link doesn't name the built commit, file and line |
| `uncarried-element` | An element in the page carries a requirement no view lists |
| `state-lost` | Going back lost the app's scroll position or the Terminal's state |
| `focus-target` | Focus didn't land where INSPECT-017 sets |
