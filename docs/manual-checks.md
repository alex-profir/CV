# Manual checks

What only a person can check, still owed on shipped features. The owner does them together in one
testing phase. Tick a check and write its result and date under it. A defect found becomes a fix in
its own pull request; one that changes behaviour updates the spec too.

The code after each check is the feature and the task it came from.

## The CV page

- [ ] **`/cv` and the not-found page** (004 T105)
  - Beside the four signed exports, at 1440 and 375 px. List each difference, then fix or accept it.
  - VoiceOver with Safari on macOS, and VoiceOver on iOS or TalkBack on Android: the heading list,
    moving by heading, dates read as words, the GitHub link read with its network and username.
  - Print to PDF on A4 and US Letter, in Chrome and in Firefox or Safari, with headers and footers
    on and background graphics off.
  - The sizes snapped to the token scale or derived with `calc()`: the phone timeline's indent, chip
    padding and the dot's offset, against the exports.

## The shells

- [ ] **The dock and the windows outside Chrome** (005 T144)
  - Safari and Firefox: the dock shows its glass without the lens, and nothing else differs from
    Chrome.
  - A window dragged behind the dock and past each edge, and minimize, restore and maximize by mouse
    and by keyboard, against `desktop-past-edge-1440.png` and `desktop-minimizing-1440.png`.

## Terminal

- [ ] **The first release** (006 T108)
  - NVDA with Firefox or VoiceOver with Safari, then VoiceOver or TalkBack on a phone: opening the
    Terminal, a command's output read once, moving by heading, and the vim view in browse and focus
    mode.
  - iOS Safari and Android Chrome: tapping the command line opens the keyboard and hides the keys,
    the newest output stays above it, and a command key or chip never opens it.
  - Forced colors in Edge, and reduced transparency.
  - Every state against the design's exports.
- [ ] **The cursor and the keys** (006 T215)
  - The macOS line-editing and readline keys in Safari and Firefox.
  - VoiceOver and NVDA with the cursor, the loading line, a stopped line and Ctrl+C.
  - Forced colors in Edge with the filled and the hollow cursor and a selection.
  - The amendment's states against the design's exports.
- [ ] **Tab and editing in vim** (006 T279)
  - iOS Safari and Android Chrome: the Tab key and the `i` key keep the keyboard open. Answer the
    100-match question with `y`, with `n`, and with the Tab key while no keyboard is open: the line
    stays as it was.
  - VoiceOver, TalkBack and NVDA with a completion, a second Tab's list and insert mode.
  - Ctrl+R in the vim view, in Safari and Firefox on macOS.
  - Forced colors in Edge with the list, the insert bar and the coloured messages.
  - The states of 2026-10-30 against the design's exports.
- [ ] **Running programs** (009 T097)
  - A screen reader through a program's output and end, on desktop and on a phone.
  - Ctrl+C, the Stop key and the sandbox attempts in Chrome, Edge, Firefox and Safari.
  - Forced colors in Edge with a program running.
  - Both terminals against the design's images.

## Show specs

- [ ] **The requirement view** (007 T088)
  - VoiceOver on macOS and iPhone, NVDA on Windows and TalkBack on Android through all four stories.
  - Edge with Windows' contrast themes, and Firefox's text-only zoom at 200%.
  - The views against the design's exports.

## Playground

- [ ] **The Playground** (008 T170)
  - VoiceOver with Safari or NVDA with Firefox through every step of story 6.
  - Its keys in Chrome, Edge, Firefox and Safari with a screen reader running.
  - Forced colors in Edge, and text-only zoom to 200% in Firefox.
  - Both shells against the design's images.

## The CV as a PDF

- [ ] **The download and the file** (011 T043)
  - The download in Chrome, Edge, Firefox and Safari, on desktop and phone, with scripting on and
    off, including a phone browser that opens PDFs in its own viewer.
  - The PDF in a screen reader: headings, lists and reading order.
  - Forced colors and 200% text on the row, and the row against the design's images.

## Settings

The wallpaper checks need a browser with WebGPU.

- [ ] **Choosing a theme**, in both shells (012 T040): choose Ocean, then Ember halfway through the
  change. The colours turn from where they are. A reload paints the theme at once, `/cv` never
  changes, and with reduced motion the change is instant.
- [ ] **The moving wallpaper**, on desktop and on a phone (012 T061): the balls mirror each other,
  answer the pointer or a finger, and bounce at the edges. A phone's own gestures still work.
- [ ] **Text size and transparency** (012 T070): at Largest both shells and every app grow and
  nothing overlaps. At Solid the dock and menus are solid.
- [ ] **Data and two tabs** (012 T078): Reset settings brings Graphite back and keeps the files, a
  second tab follows within 2 seconds, and with storage blocked Settings says nothing is kept.
- [ ] **Offline** (012 T088): all of Settings with the network off, after one visit online.
- [ ] **The three scenarios in one go** (012 T099): themes, the wallpaper, and accessibility and data,
  in a WebGPU browser and on a phone. The steps the build no longer matches are corrected.
- [ ] **The feel and the look** (012 T100)
  - The wallpaper's water, push and mirror, and how smooth a theme change is.
  - The balls moved, then the wallpaper switched off: they ease to a halt and the glows stay there.
    Switched on, they start from there. With Always reduce it is instant, with no jump.
  - A screen reader through the picker, the switch and the dialogs. Forced colors and text-only zoom
    in each browser.
  - The built pages against the design's exports.
- [ ] **A kept place** (012 T119): the still glows and the first moving frame match, a reload looks
  seamless, and the windows come back.
- [ ] **The held drawing** (012 T134): with the balls in one place, screenshots moving, switched off
  after the halt, with Always reduce and on again show no pixel changed. A theme change while held
  ends on the new colours with no swap. Forced colors bring the CSS glows back at the held place.

## Other work owed

Measurements, tests and reports, not checks by hand.

- [ ] **Measure a theme change** with the CV, Terminal, Files and Playground open (012 T039): no task
  over 50 ms in the 600 ms, and the frame rate holds. If it fails, register only the root's
  properties for the change.
- [ ] **Measure the moving wallpaper** in a WebGPU browser (012 T060): the frame rate, the cost at
  quarter resolution, and no `wallpaper-` request before the shell is ready. Its bundle was 52,161 B
  gzipped when last measured.
- [ ] **Test the moving wallpaper's pixels** (012 T043): the shader's falloff against the CSS glows,
  and a real phone's rotation. The rest of the test runs on a mock adapter.
- [ ] **Report just-bash's gaps upstream** (006 T129): the owner files the issues. Drafts exist for
  G1, G2, G5, G11, G13, G14, G28, G29, G31 and G38. G18 to G23, G25, G27, G30 and G32 to G37 have
  none yet.
- [ ] **Bring the tokens and the mockups back to Penpot** (004 T109): import the hand-written token
  export, export it again, review any difference and regenerate the output. Add the Penpot link to
  the CV page's `review.md`, then do the same for each later design that has only a local mockup.
