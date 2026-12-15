# Contract: the Settings app

## Declaration (`src/apps/settings/app.tsx`, in the `os` script)

```ts
export const settingsApp: App = {
  id: 'settings',
  name: siteText.os.views.settings,         // "Settings"
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: SettingsIcon,                        // the design's own icon
  Content: SettingsLoader,                   // imports the bundle on first render (research R1)
  focusOnOpen: '.settings [data-focus-first]', // the first section's heading
  // No menuItems of its own: its controls are in the window.
};
```

`APPS` becomes `[cvApp, terminalApp, playgroundApp, filesApp, settingsApp]`, the order the design
sets (FR-001, 005 FR-003). os-core's `ViewId` gains `'settings'`, its reducer places the window as it
places Files' (size and offset are the design's), and `AppOs.open`'s `OpenView` gains `'settings'`.
`isView` in `Os.tsx` accepts it. The desktop menu bar's site menu gains "Settings…" below "About
this site", dispatching `{ type: 'open', view: 'settings' }` (FR-002); opening a window that is
open brings it forward, as the dock does.

## The bundle (`assets/settings-<hash>.js`, its style `assets/settings-<hash>.css`)

```ts
export function mount(host: SettingsHost): { Settings: (props: AppProps) => ReactNode };

type SettingsHost = {
  react: typeof import('react');
  jsx: typeof import('react/jsx-runtime');
  announce(text: string): void;               // the shell's announcer (FR-025)
  dialog: DialogComponent;                    // Files' confirmation dialog, lent (R15)
  files: { count(): number; bytes(): number; reset(): void };  // the Files store's (010 FR-026, R14)
  shell: 'desktop' | 'mobile';
  repository?: string; resume: Resume;        // About
};
```

- `Content` is `SettingsLoader`, Files' `loadBundle` widened to `'files' | 'picker' | 'settings'`
  (R13); the addresses come from `#os`'s `data-settings` and `data-settings-style`.
- The bundle's React is the `os` script's, through the same `host-react` indirection as Files'; the
  build fails if the bundle holds React's own code.
- A failed import shows one line in Files' notice form, "Settings couldn't load.", with Try again;
  the shell is untouched. The settings already applied stay applied (they are attributes, R3).

## The window

```text
Desktop                                   Phone (full screen)
┌ Settings ───────────────────────┐       ┌ Settings ─────────┐
│ Appearance │ Theme               │       │ Appearance      › │
│ Accessib.  │ [Graphite][Ocean]…  │       │ Accessibility   › │
│ Data       │ Moving wallpaper [●]│       │ Data            › │
│ About      │                     │       │ About           › │
└─────────────────────────────────┘       └───────────────────┘
```

The four sections, in this order (FR-003). On desktop the list is a sidebar of buttons with
`aria-current`, the content is the chosen section's; on phones the list is the first screen and each
section opens full screen with a Back control. The wireframes in `design/` decide the rest.

### Appearance
- **Theme**: a `role="radiogroup"` named "Theme", five `role="radio"` buttons, each with the
  preset's name, a thumbnail (the preset's wallpaper glows at their start positions, a small window
  in its accent) and, when selected, a ring and a check (FR-014). Roving tabindex; Arrow keys move
  and select; Home and End go to the first and last.
- **Moving wallpaper**: a `role="switch"`. When it can't be on, it is `aria-disabled="true"` and
  `aria-describedby` names the reason (FR-039, FR-040).

### Accessibility
- **Motion**: a two-option choice, "Follow system" and "Always reduce"; when the system asks, it
  reads "Reduced by your system" and the choice is fixed (FR-050).
- **Transparency**: "Follow system" and "Solid" (FR-051).
- **Text size**: "Default", "Larger", "Largest" (FR-052).

### Data
- The list of what the site remembers, with sizes (FR-060), and the two resets, each opening a
  dialog (FR-061, FR-062). The not-kept notice shows here and nowhere else (FR-063).
- The kept layout's row, "Open windows", counts the windows a reload would bring back (the
  desktop's, or a phone's open app), read from the shell's state, which the loader lends the bundle
  with a way to follow it; "nothing saved" at none. It has no reset: closing windows empties it
  (FR-079; added 2026-12-15).

### About
- The site name, links to `/cv` and the repository, the build, and "Show specs" at the window's top
  as every app has it (FR-004, 007 FR-001).

## Words

Every visible and announced word is in `site-text.ts` under `siteText.settings` (the pattern of
`siteText.files`): the section names, the presets' names, the controls' labels and values, the
reasons ("Turned off because motion is reduced." and "This browser can't draw the moving
wallpaper."), the Data lines, the dialogs, the notice, and the announcement "Theme: {name}".

## `data-req` targets

| Element | `data-req` |
|---------|-----------|
| The window's root | `012-settings-FR-001 012-settings-FR-073` |
| The sidebar or grouped list | `012-settings-FR-003` |
| The menu bar's "Settings…" item | `012-settings-FR-002` |
| The theme group and each preset | `012-settings-FR-010 012-settings-FR-014 012-settings-FR-015` |
| The Moving wallpaper switch and its reason | `012-settings-FR-030 012-settings-FR-039 012-settings-FR-040` |
| The Motion, Transparency and Text size controls | `012-settings-FR-050`, `012-settings-FR-051`, `012-settings-FR-052` |
| The Data list | `012-settings-FR-060` |
| The kept layout's row | `012-settings-FR-079` |
| Reset my files, Reset settings | `012-settings-FR-061`, `012-settings-FR-062` |
| The not-kept notice | `012-settings-FR-063` |
| About | `012-settings-FR-004` |

## Focus and announcing

- Opening the window focuses the first heading (`focusOnOpen`). A dialog returns focus to the
  control that opened it (FR-070).
- A choice of preset announces "Theme: {name}" once, as the change starts (FR-025). The other
  choices are announced by their own state change (a switch, a radio), not by a message.
