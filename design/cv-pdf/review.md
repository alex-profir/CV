# Design Review: CV PDF Download

**Status**: Approved (mockup `27606f2`, 2026-11-24)

<!--
  Status moves from Draft to Approved only when the project owner signs off the design.
  Until then, no UI code is written for this feature.
-->

**Design**: a local mockup, built from the real `/cv` page, so only the download row is new.

## What is reviewed

| Artifact | File |
|----------|------|
| Wireframes and site text | [wireframes.md](wireframes.md) |
| Exports: desktop at 1440 × 900 | `exports/desktop-1-intro-1440.png`, `exports/desktop-2-link-focused-1440.png` |
| Exports: phone at 375 × 812 and 320 × 568 | `exports/phone-1-intro-375.png`, `exports/phone-2-intro-narrow-320.png` |
| Penpot file | None: the design is a local mockup |

## Design decisions

- **A contact row, not a button**: the link joins the contact rows as their last row, labelled `CV`,
  so it reads as one more way to get the CV and adds no new component or style.
- **↓ arrow**: a downward arrow in the site's arrow set says the link downloads, as ↗ says a link
  leaves the site.
- **Hidden in print**: the row is a site element, so the PDF never contains its own download link.

## Sign-off

- Reviewed mockup: commit `27606f2`, a local mockup. Approved by the owner on 2026-11-24.
- The PDF stays complete, matching /cv (7 A4 pages today); a shorter print is not part of this feature (owner, 2026-11-24).
