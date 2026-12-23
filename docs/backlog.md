# Backlog

Small adjustments to shipped features ([the design gate](rules.md#design-gate)): where what ships
differs from the signed design. The next design work on a screen takes its entries in.

| Date | Feature | What changed | Why |
|------|---------|--------------|-----|
| 2026-11-02 | playground | The Keys list gains Insert Line Below, `Cmd+K Enter` or `Ctrl+K Enter`, with the note "Not VS Code's key: Run takes {key}." `desktop-39` doesn't show the row | Monaco's key for it is Run's (PLAY-083), so pressing it never inserted a line while the palette still showed it (PLAY-084) |
| 2026-12-15 | files | With 5 Playground windows open and the plain one gone after a Save As, the dock still opens a new plain window. D27's dialog covers only opening a file | Accepted by the owner: rare, and no design shows it |
| 2026-12-15 | files | A rename (`mv`) onto a file another Playground window holds unsaved leaves the renaming window with no file and the "was deleted" notice, whose words fit that case loosely | Accepted by the owner: rare, and no words are signed for it |
| 2026-11-02 | terminal | `help` lists `jq [filter] [path]`, "Filter JSON", in place of `jq [path]`, "Pretty-print JSON". The signed design shows the old words | `jq` takes filters since 2026-10-31 (TERM-056) |
| 2026-12-14 | terminal | The app icon is a dark screen in a grey frame, in place of the flat dark tile with a hairline edge. The mint prompt mark and periwinkle underscore stay, drawn heavier | The owner wanted the app icons to read as distinct, solid dock icons |
| 2026-12-14 | playground | The app icon is white braces and play mark on a blue tile, in place of night on an amber-to-rose tile | The amber tile stood out from the other icons |
| 2026-12-14 | inspector | The copy of a spec view that fades out on Back lays out only the specs in sight. Scrolled far down, it can fade from another part of the list | Laying out the whole copy took About's Back past INSPECT-035's 100 ms as specs were added |
| 2026-12-17 | cv-page | The intro's "Based in" row adds the ways of working after the location: "Timișoara, Romania · Remote or hybrid". The signed design shows the location alone | Recruiters filter on it, and the CV said it nowhere (PAGE-008) |
| 2026-12-17 | settings | About's "Build" row is "Version", such as "v1.0.0 · 6c7ba65 · 15 December 2026", and links to the commit. The signed design shows "Build" with the commit and the day, and no link | The site has releases from 1.0.0 on, and the version should lead to its exact code (SETTINGS-004) |
| 2026-12-23 | inspector, terminal, files, os-shell | The site lists specs by name with their count of requirements, without a number or a status. A requirement shows its new ID, such as `TERM-056`, and planned ones are counted beside the name. About this site, "What's this?" and the Terminal's `specs` say "every part of the site" in place of "every feature". The signed designs show numbers, statuses and short IDs | The specs moved to asf's format, which has no numbers and no status |
