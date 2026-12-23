# Rules

What every change to this site follows. An exception is written in its plan, and the owner approves
it there.

## Speed first

- A check costs what the risk is worth. Where two would catch the same problem, the cheaper one
  blocks the merge and the other runs later.
- A bug fix or small change goes from push to mergeable in 10 minutes. A check that breaks this is
  made faster or moved later.
- A failure never restarts work from zero. A run stops at the first one, and the next takes only what
  failed or never ran.
- Checks that take seconds stay on every pull request.
- This relaxes how changes reach `main`, never what visitors get.

## Specs

- A change in behaviour updates its spec in the same pull request. Code that does what no spec
  describes is a defect.
- A bug fix makes the code do what its spec already says, and changes no spec.
- Specs say what and why. How belongs in the plan.
- Every requirement has a stable ID, never reused or renumbered. A dropped one is marked removed,
  not deleted.
- Every requirement has an automated test that names its ID, unless its heading marks it planned. CI
  fails without one.
- A UI element that implements requirements lists their IDs in `data-req`, separated by spaces.

## Design gate

A change to what a visitor can see needs a design the owner signed, or a reason it needs none. The
plan says which in its header, in one of three forms:

- `design: design/<key>/review.md`: a new screen or state, or a new layout or structure.
- `design: small adjustment, <reason>`: a fix to spacing, colour, alignment, wording or an icon.
  The same branch adds its row to [the backlog](backlog.md). If it is unclear whether a change is
  small, it isn't, unless the owner says so.
- `design: none, <reason>`: a refactor, or a fix the eye can't see.

Work without a plan says the same in a commit message line starting with `Design: `. With a plan,
only the plan counts. A change to CV data alone needs neither.

`design/<key>/` holds:

- `wireframes.md`: every new screen and state, for each shell the feature supports.
- `exports/`: a PNG of each, for each shell.
- `review.md`, with these three lines, which only the owner fills in:

  ```text
  **Status**: Approved
  **Signed**: <name>, <YYYY-MM-DD>
  **Mockup**: <link or path>
  ```

The mockup is in Penpot, or an HTML page that reads the site's tokens.

**Never ask for a plan's approval before its design is signed and committed**, and show its `design:`
line when asking. The approval locks that line and everything in `design/<key>/`. To change either,
the owner signs and approves again with a new `approved:` line. A second one on the same day must
differ: `approved: <name> (2), <YYYY-MM-DD>`.

`npm run design-check` enforces this in CI and in every local run.

## One source of truth

- Every CV fact lives in `packages/content`. No app, shell or page writes one out.
- Design tokens come from Penpot's export. It may be written by hand, in exactly Penpot's
  form.
- Motion tokens live in `packages/tokens/motion`, in the same format, because Penpot has no type
  for them. A token Penpot can hold moves there under its own name.
- Code reads both through the generated token output. Each fact and token is defined once, and
  literal token values in components or styles are defects.

## Two shells

- The desktop and mobile shells share `os-core` and `packages/content`. Shell-specific code stays
  in its shell.
- An app declares its shells beside its own code.
- Every spec says, for each shell, whether the feature is supported and what the other one shows
  instead.

## Offline

- Every app's spec says what it does offline.
- What can work offline must, all CV content included.
- An app that needs the network says why in its spec, and offline says so, never showing a blank or
  broken view.

## Recruiter first

- From first load, the CV is at most one click or tap away, on both shells.
- `/cv` is server-rendered, and reads in full without JavaScript or the shells.
- Nothing may come in front of the CV: no splash screen, forced onboarding or modal.

## Accessible and fast

- Both shells and `/cv` meet WCAG 2.2 AA.
- The desktop shell works fully by keyboard: opening, focusing, moving and closing windows, the
  dock and menus, and leaving every app, with visible focus throughout.
- With `prefers-reduced-motion`, non-essential animation goes or becomes a non-moving transition.
- Lighthouse scores 90 or more in every category, on mobile and desktop.
- These are checked before merge, by machine wherever possible. What only a person can check may
  wait in [the manual checks](manual-checks.md).

## Original design

- Interaction may borrow from macOS and iOS. The look is the site's own.
- No Apple icons, glyphs, fonts, wallpapers, logos or other assets,
  copied or traced.

## Simple and vetted

- A dependency, agent skill or abstraction needs a written reason in the plan: what it solves, and
  why something simpler was not enough.
- Vendors' own tools come before community forks and wrappers.
- Unjustified complexity found in review is removed.
- `docs/` and `specs/` are public. They hold no secrets or private data.
