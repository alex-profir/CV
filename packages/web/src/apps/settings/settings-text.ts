// The words only Settings' bundle shows (012-settings design/wireframes.md
// Site text, contracts/settings-app.md Words). Patterns hold `{key}`
// placeholders, filled by `fill`. The app's name, the site menu's item and
// the loader's failure line are in site-text.ts, because the `os` script
// shows them; Reset my files' dialog is Files' own, with its own words.
export const settingsText = Object.freeze({
  label: 'Settings',
  // The sections, in order (FR-003), and the phone's Back row.
  sections: { appearance: 'Appearance', accessibility: 'Accessibility', data: 'Data', about: 'About' },
  back: 'Settings',
  // Appearance (D01 to D08).
  theme: 'Theme',
  themeHint: 'Colours the wallpaper and the accents of the shell and its apps. The CV keeps its own look.',
  presets: { graphite: 'Graphite', ocean: 'Ocean', ember: 'Ember', forest: 'Forest', violet: 'Violet' },
  announceTheme: 'Theme: {name}',
  wallpaper: 'Moving wallpaper',
  wallpaperHint: 'Two soft lights drift behind the windows and move away from the pointer.',
  reasons: {
    motion: 'Turned off because motion is reduced.',
    graphics: "This browser can't draw the moving wallpaper.",
  },
  // Accessibility (D09 to D11).
  motion: 'Motion',
  motionValues: { system: 'Follow system', reduce: 'Always reduce' },
  motionBySystem: 'Reduced by your system',
  motionHint: 'Reduces animation and movement across the site, including the moving wallpaper.',
  motionHintSystem: 'Your device asks for less motion, so this stays on.',
  transparency: 'Transparency',
  transparencyValues: { system: 'Follow system', solid: 'Solid' },
  transparencyHint: 'Solid makes the dock, menus and windows opaque.',
  text: 'Text size',
  textValues: { default: 'Default', larger: 'Larger', largest: 'Largest' },
  textHint: "Scales the text of the shell and its apps. The CV keeps your browser's text size.",
  // Data (D12, D13).
  data: {
    files: 'Your files',
    playground: 'Playground code and options',
    settings: 'Settings',
    folders: { one: '{n} folder', other: '{n} folders' },
    fileCount: { one: '{n} file', other: '{n} files' },
    programs: { one: '{n} program', other: '{n} programs' },
    settingsCount: { one: '{n} setting', other: '{n} settings' },
    // The kept layout (FR-079, design review Addendum 2026-12-15).
    layout: 'Open windows',
    windowCount: { one: '{n} window', other: '{n} windows' },
    // A count and a size, joined (D12).
    withSize: '{count} · {size}',
    kilobytes: '{n} KB',
    nothing: 'nothing saved',
    line: 'The site keeps these on this device. None of it leaves your device.',
  },
  resetFiles: {
    label: 'Reset my files',
    hint: 'Removes the files and folders you made. Settings and the Playground stay.',
    button: 'Reset my files…',
  },
  resetSettings: {
    label: 'Reset settings',
    hint: 'Puts every setting back: Graphite, moving wallpaper on, motion and transparency following your system, text size Default.',
    button: 'Reset settings…',
    // The dialog (D15).
    heading: 'Reset settings?',
    body: "Theme goes back to Graphite, the moving wallpaper turns on, motion and transparency follow your system and text size is Default. Your files and the Playground's code are not touched.",
    keep: 'Keep my settings',
    confirm: 'Reset settings',
  },
  // The not-kept notice (D16), only in Data.
  notKept: "This browser can't keep your settings. They work until you close this page.",
  dismiss: 'Dismiss',
  // About (D17).
  about: {
    site: 'Site',
    cv: 'CV',
    openCv: 'Open the CV',
    repository: 'Repository',
    source: 'Source on GitHub',
    build: 'Build',
    buildValue: '{hash} · {date}',
  },
});
