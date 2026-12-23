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
sets (SETTINGS-001, SHELL-003). os-core's `ViewId` gains `'settings'`, its reducer places the window as it
places Files' (size and offset are the design's), and `AppOs.open`'s `OpenView` gains `'settings'`.
`isView` in `Os.tsx` accepts it. The desktop menu bar's site menu gains "Settings…" below "About
this site", dispatching `{ type: 'open', view: 'settings' }` (SETTINGS-002); opening a window that is
open brings it forward, as the dock does.

## The bundle (`assets/settings-<hash>.js`, its style `assets/settings-<hash>.css`)

```ts
export function mount(host: SettingsHost): { Settings: (props: AppProps) => ReactNode };

type SettingsHost = {
  react: typeof import('react');
  jsx: typeof import('react/jsx-runtime');
  announce(text: string): void;               // the shell's announcer (SETTINGS-025)
  dialog: DialogComponent;                    // Files' confirmation dialog, lent (R15)
  files: { count(): number; bytes(): number; reset(): void };  // the Files store's (FILES-026, R14)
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

The four sections, in this order (SETTINGS-003). On desktop the list is a sidebar of buttons with
`aria-current`, the content is the chosen section's; on phones the list is the first screen and each
section opens full screen with a Back control. The wireframes in `design/` decide the rest.

### Appearance
- **Theme**: a `role="radiogroup"` named "Theme", five `role="radio"` buttons, each with the
  preset's name, a thumbnail (the preset's wallpaper glows at their start positions, a small window
  in its accent) and, when selected, a ring and a check (SETTINGS-014). Roving tabindex; Arrow keys move
  and select; Home and End go to the first and last.
- **Moving wallpaper**: a `role="switch"`. When it can't be on, it is `aria-disabled="true"` and
  `aria-describedby` names the reason (SETTINGS-039, SETTINGS-040).

### Accessibility
- **Motion**: a two-option choice, "Follow system" and "Always reduce"; when the system asks, it
  reads "Reduced by your system" and the choice is fixed (SETTINGS-050).
- **Transparency**: "Follow system" and "Solid" (SETTINGS-051).
- **Text size**: "Default", "Larger", "Largest" (SETTINGS-052).

### Data
- The list of what the site remembers, with sizes (SETTINGS-060), and the two resets, each opening a
  dialog (SETTINGS-061, SETTINGS-062). The not-kept notice shows here and nowhere else (SETTINGS-063).
- The list has two rows: the visitor's files and the Playground's saved code and options. No row for
  the settings or the kept layout (amended 2026-12-16; SETTINGS-060, SETTINGS-079).

### About
- The site name, links to `/cv` and the repository, the version linked to its commit, and "Show
  specs" at the window's top as every app has it (SETTINGS-004, INSPECT-001).

## Words

Every visible and announced word is in `site-text.ts` under `siteText.settings` (the pattern of
`siteText.files`): the section names, the presets' names, the controls' labels and values, the
reasons ("Turned off because motion is reduced." and "This browser can't draw the moving
wallpaper."), the Data lines, the dialogs, the notice, and the announcement "Theme: {name}".

## `data-req` targets

| Element | `data-req` |
|---------|-----------|
| The window's root | `SETTINGS-001 SETTINGS-073` |
| The sidebar or grouped list | `SETTINGS-003` |
| The menu bar's "Settings…" item | `SETTINGS-002` |
| The theme group and each preset | `SETTINGS-010 SETTINGS-014 SETTINGS-015` |
| The Moving wallpaper switch and its reason | `SETTINGS-030 SETTINGS-039 SETTINGS-040` |
| The Motion, Transparency and Text size controls | `SETTINGS-050`, `SETTINGS-051`, `SETTINGS-052` |
| The Data list | `SETTINGS-060` |
| The Data list, no layout row | `SETTINGS-079` |
| Reset my files, Reset settings | `SETTINGS-061`, `SETTINGS-062` |
| The not-kept notice | `SETTINGS-063` |
| About | `SETTINGS-004` |

## Focus and announcing

- Opening the window focuses the first heading (`focusOnOpen`). A dialog returns focus to the
  control that opened it (SETTINGS-070).
- A choice of preset announces "Theme: {name}" once, as the change starts (SETTINGS-025). The other
  choices are announced by their own state change (a switch, a radio), not by a message.
