# Seamless reload: design

Date: 2026-12-15. Lands in PR #72 (owner's choice).

## Intent

A refresh, or a return visit, looks like nothing happened: the wallpaper's balls are where they were,
the same windows are open where they were left, and nothing fades in.

## Goals

- The balls carry on from where they were.
- No wallpaper fade, on entering the page or on switching Still and Moving.
- Open apps and windows come back, as macOS reopens them.

## Not now

- Liquid glass and the balls morphing. The owner rejected the mockup on 2026-12-15 and skipped both.
- App contents: Terminal output, scroll positions, the Settings section, the Files folder, unsaved
  text in the Playground (a reload already loses it).
- Changing the window open and close animations, or the preset's 0.6 s colour change.

## Behaviour

### Balls

- Kept: ball a's position (as fractions of the screen), its velocity and the drift's clock. Ball b is
  its mirror, so it needs nothing of its own.
- The first paint shows the still glows at the kept place. The canvas then takes over there and
  keeps moving with the kept velocity.
- The kept place also applies to the Still wallpaper and under reduced motion.
- This replaces 012's "where they stopped is not kept across reloads".
- Check: at a kept place, the still glows and the canvas's first frame match in screenshots. The fade
  used to hide any difference.

### No fade

- The canvas replaces the still glows in one frame, and the glows replace it in one frame.
- Turning the wallpaper off still eases the balls to a halt. That is movement, not a fade.

### Reopening

- Kept: each window's app or document, position, size, minimized and maximized state, whether it
  shows its specs, the stacking order and the focus. On a phone, the open app.
- Always on, with no setting.
- Nothing kept yet: today's first load, with the CV open. Everything closed last time: an empty desktop.
- A smaller screen: windows are fitted to it, as on a resize.
- A window of a deleted file is left out. If the files aren't ready at restore, it opens and 010's
  handling of a deleted file applies.
- A layout kept in the other shell follows today's shell switch: a phone opens the front window's app
  if the app has a phone version; the desktop places the phone's open app in the default position.
- A phone reload with an app open reuses its history entry, so Back still goes home.
- A link to an app opens on top of the restored windows.
- The default layout never shows first. The window is held back only when a record exists, and CSS
  alone reveals it after a delay if the shell's script never runs.
- Restoring plays no animation and announces nothing beyond what a first load does.

### Keeping

- One record, `cv-session`, apart from `cv-settings`. It never leaves the device.
- Written when the page is hidden or left, not on every frame. With two tabs, the last one wins.
- A damaged or unreadable record, or blocked storage, gives today's first load. Nothing throws.
- Settings' Data section lists it. It has no reset of its own: closing windows empties it.
  The row changes a signed screen, so the owner signs a line in 012's `design/review.md`.

## Approaches

1. **Restore after the shell starts, hiding the default window until then (my call).** The inline
   script sees a kept record, holds the pre-rendered window back and places the glows. The reducer
   then applies the record. Small, and keeps one renderer.
2. **Draw the kept windows from the inline script.** Earliest paint, but it repeats the shell's
   rendering and breaks hydration.
3. **Keep the state in `sessionStorage`.** Covers a refresh but not a return visit.

## Constraints

- Byte limits: the `os` script is 158,457 B under a cap of 158,748, and the inline script 591 of
  600 B. Both limits must rise. The builder measures, then asks the owner for the new numbers.
- Amendments (Constitution XI): 005's "No window, position or scroll position is remembered between
  visits"; 012's FR-032, FR-039, FR-042 and its fade; `docs/vision.md`, "What the site remembers".
- `/cv` is unchanged.
- PR #72's `verify:feature` must run again before signoff.

## Left to the builder

The record's format, the action that applies it, how a kept document window gets its file back, and
which tests change. Tests cover the record's parsing and the restore rules above.
