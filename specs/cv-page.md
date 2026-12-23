# The CV page
prefix: PAGE
code: packages/web/src/cv, packages/web/src/pages, packages/web/src/format, packages/web/src/sw, packages/web/test, tools/site-check

The plain page at `/cv` that shows the owner's whole CV, for recruiters, hiring managers and
engineers to read, print and share, and the not-found page. It also sets up the checks that every
page of the site passes before a merge. It is made for the current and the previous major version of
the main desktop and phone browsers.

**Shells**: neither. `/cv` is independent of the shells and works at phone and desktop widths in any
browser. Inside both shells, the CV app shows the same CV (SHELL-006).

**Offline**: the whole of `/cv` and the not-found page work after one complete online visit to `/cv`
or the site root (PAGE-059), with no offline banner, as nothing is missing. The first visit needs
the network, to fetch the page. Storing the page needs scripting, so with scripting off it is only
promised online. The links lead to other sites, which need the network.

## Content

### PAGE-001 Every section of the CV
`/cv` MUST show every section of the CV document that this spec supports (basics with its profiles,
work, projects, education, skills, languages and interests), in the order the approved design sets.
Entries within a section MUST keep the CV document's order.

### PAGE-002 Every shown field
For each supported section, the page MUST show every field listed here, whenever the CV document
holds it.

- Basics: name, label (the role), email, url, summary, and location (city, region, country code).
- Profiles: network, username, url.
- Work: name, position, location, url, start date, end date, description, summary, highlights.
- Projects: name, description, entity, type, roles, url, start date, end date, highlights, keywords.
- Education: institution, area, study type, url, start date, end date, score, courses.
- Skills: name, level, keywords.
- Languages: language, fluency.
- Interests: name, keywords.

### PAGE-003 CV text from one source
Every word of CV text on the page MUST come from the CV document when the site is built. Changing a
CV fact MUST take one edit, in the CV document, and no edit to the page. The content check MUST pass
over the page's source with no exception added for it. The one exception is the ways of working
after the location (PAGE-008), which come from the site data.

### PAGE-004 Empty parts left out
An optional section that is empty or absent MUST be left out, with no heading and no empty space. An
absent field MUST be left out, with no empty label, separator or placeholder.

### PAGE-005 Unsupported content fails the checks
The checks (PAGE-048) MUST fail when the CV document holds a section this spec doesn't support
(volunteer, awards, certificates, publications or references) with at least one entry, or a field
that PAGE-002 doesn't list, such as phone, image, or the location's address or postal code, and MUST
name the section or field. An unsupported section that is empty or absent MUST pass, as it has
nothing to show (PAGE-004). Nothing in the CV document may be silently missing from the page. The
document's `$schema` field and `meta` section describe the document, not the CV, so they MUST NOT be
shown or reported.

### PAGE-006 Site text holds no facts
Text on the page that isn't CV content, such as section headings, the word used for an ongoing date
and the not-found message, MUST be in English, MUST be set by the approved design, and MUST NOT
contain a CV fact.

### PAGE-007 Every character drawn as written
The page MUST show every character of the CV document exactly as written, including non-ASCII
characters. The site's fonts MUST draw every character the CV document uses, and the checks MUST
fail, naming the character and where it appears, when a font can't draw one.

### PAGE-008 Location with country name
The location MUST be shown as the city, the region if present, and the country's common English name
for its ISO 3166-1 alpha-2 code, such as "United States" or "South Korea", rather than ISO's formal
short name. When the site data gives the ways of working the owner is open to, they MUST follow the
location in the intro, after a " · ".

## Dates

### PAGE-009 Dates at the given precision
Dates MUST be shown in English at the precision the CV document gives: a year alone, a month and
year, or a day, month and year. The page MUST NOT add a month or a day the CV document doesn't give.

### PAGE-010 Ongoing, single and missing dates
An entry with a start date and no end date MUST be shown as ongoing, from its start date to the
present. An entry with only an end date MUST show that date alone. An entry whose start and end are
the same at the precision given MUST show the date once. An entry with no dates MUST show no date
line.

### PAGE-011 Dates for screen readers and machines
Every date MUST read naturally to a screen reader, with month names as words and a word, not a bare
symbol, between a start and an end date. Every date MUST also carry a machine-readable form.

## Links

### PAGE-012 Email, profiles and entries link
The email MUST be a link that opens a new message to it. Every profile with a URL, the basics URL,
and every work, project and education entry with a URL MUST be a link to that URL. An entry or
profile without a URL MUST show its name as plain text.

### PAGE-013 Link text says its purpose
Every link's purpose MUST be clear from its own text: a profile link names its network, and a link
to an entry names the entry.

## What the server sends

### PAGE-014 Full content without scripts
The full content of `/cv` MUST be in the page the server sends. No content, style or layout may
depend on a script running.

### PAGE-015 Nothing broken with scripting off
With scripting turned off, nothing on the page may be missing or broken, and the page MUST NOT show
a control that needs a script to work.

### PAGE-016 Nothing from other sites
Every page MUST load everything it uses (fonts, styles, scripts and images) from the site itself,
and MUST make no request to any other site. There MUST be no analytics, tracking or third-party
embeds. Following a link is the visitor's choice and is not a request the page makes.

### PAGE-061 Name and role within 2.5 seconds
Under Lighthouse's mobile profile, with its simulated slow connection, the owner's name and role
MUST be visible within 2.5 seconds of the request.

## Addresses

### PAGE-017 One page, one declared address
`/cv` and `/cv/` MUST show the same page. Query parameters and fragments MUST NOT change what the
page shows, online or offline. `/cv` and the site root MUST each declare their full address at the
site's domain, for search engines (a canonical link) and for link previews (`og:url`), taken from
the site data's origin. A page MUST NOT declare an address when the site data has no origin, and the
not-found page MUST NOT declare one.

### PAGE-018 (removed)

### PAGE-019 Not-found page for unknown paths
An unknown path MUST answer with a not-found status and a not-found page that says the page doesn't
exist and links to `/cv`. The not-found page MUST meet the same requirements as `/cv` for
accessibility, tokens, fonts and requests to other sites.

## Layout and reading

### PAGE-020 No sideways scrolling
The page MUST read without horizontal scrolling at every width from 320 px to at least 2560 px, with
line lengths kept readable on wide screens as the design sets.

### PAGE-021 Zoom, larger text and spacing
The page MUST keep all content and function when text is resized to 200% with the browser's zoom or
text-only zoom, when the page is zoomed to 400% on a window 1280 px wide, and when text spacing is
overridden as WCAG 2.2 success criterion 1.4.12 describes.

### PAGE-022 Long words wrap
A long word or URL MUST wrap within its column at every width, and never overflow the screen or be
cut off.

## Structure

### PAGE-023 One main heading
The page MUST have exactly one main heading. It holds the owner's name, or a site heading set by the
design when the CV document has no name.

### PAGE-024 Headings for sections and entries
Every shown section MUST have its own heading, one level below the main heading. Every work, project
and education entry MUST have its own heading, one level below its section's heading. Heading levels
MUST NOT skip.

### PAGE-025 Landmarks and named regions
The CV MUST sit inside one main landmark. Every shown section MUST be a region named by its heading.
Site elements that aren't CV content MUST sit outside the main landmark, except the download link
(PDF-001), which sits in the intro block.

### PAGE-026 Lists marked as lists
Lists in the CV, such as highlights, keywords, courses, profiles and languages, MUST be marked as
lists.

### PAGE-027 Language and reading order
The page MUST declare English as its language. The reading order of the page MUST match its visual
order at every width, and keyboard focus MUST follow the same order.

## Accessibility

### PAGE-028 WCAG 2.2 AA at every width
`/cv` and the not-found page MUST conform to WCAG 2.2 Level AA at every width in PAGE-020, including
color contrast and target size.

### PAGE-029 Links by keyboard, visibly focused
Every link MUST be reachable and usable with the keyboard alone, in reading order. When focused, it
MUST show a visible focus indicator with a contrast of at least 3:1 against its surroundings, and
MUST NOT be hidden behind other content.

### PAGE-030 Forced colors
With forced colors active, all text, links, headings, separators and focus indicators MUST stay
visible and distinguishable. No content may rely on a background image or a background color alone.

### PAGE-031 Reduced motion
When the visitor asks for reduced motion, the page MUST show no non-essential motion.

## Print

### PAGE-032 Only the CV is printed
Printing `/cv` on A4 and on US Letter MUST give the whole CV and nothing else: site elements that
aren't CV content are left out, and no text is cut off at a page edge. The page MUST NOT add a
running header, footer or page number of its own. The browser's own headers and footers are the
visitor's choice in the print dialog, and the page MUST NOT try to remove or replace them.

### PAGE-033 Printed links show their address
In print, every link MUST show its address next to its text, unless its text already is the address.

### PAGE-034 No heading stranded in print
In print, no section heading or entry heading may be the last line on a page. It MUST stay on the
same page as the start of what it introduces.

### PAGE-035 Print without background colors
In print, all text MUST be legible with background colors and images turned off, and no information
may rely on color alone.

## Sharing

### PAGE-036 Title and description for sharing
The page's title MUST hold the owner's name and role from the CV document. Its description MUST be
the CV document's summary, or the role when there is no summary. Link previews MUST use the same
title and description, and no preview image.

### PAGE-037 Title without name or role
When the CV document has no name, or no role, the title MUST use what is present, falling back to
the site heading of PAGE-023. No empty title or description may be declared.

## Offline

### PAGE-038 (removed)

### PAGE-039 New version on the next visit
An online visit after a new version is published MUST show the new version on that visit, and MUST
replace the stored copy with it. A stored copy MUST always be one complete version, never a mix of
parts from two versions.

### PAGE-040 Stored copy when the network fails
When the network fails or is unavailable and a stored copy exists, the page MUST show the stored
copy, not a browser error.

### PAGE-041 Offline support stays invisible
Offline support MUST NOT add any step, prompt or interruption in front of the CV, such as an install
prompt or a reload request. When offline storage isn't available, the page MUST work online and show
no error.

## Design, tokens and fonts

### PAGE-042 Matches the approved mockup
The page and the not-found page MUST match the approved Penpot mockup at phone and desktop widths,
and the approved print wireframe in print.

### PAGE-043 Token export from the mockup
The token export (TOKENS-001) MUST hold the tokens of the approved mockup, exported from the site's
Penpot file. When Penpot can't be reached, the export MAY instead be written by hand in the form
Penpot exports, with the approved mockup's values, and MUST then be imported into Penpot and
exported again once Penpot can be reached. Starter tokens that the design doesn't use MUST be
removed. The motion token source changes only if the design uses motion.

### PAGE-044 Design values only from tokens
The page's styles and components MUST read every design value from tokens. The token check MUST pass
over them, and MUST hold no exception added for this page, other than a change made under PAGE-046.

### PAGE-045 Licensed fonts from the site
The page's fonts MUST be chosen in the approved design, MUST be under a license that allows them to
be served by the site and published in a public repository, and MUST be served by the site itself.
Each font's license MUST be in the repository next to the font. No font may be an Apple font or the
operating system's interface font. Text MUST stay visible in a fallback font while the design's
fonts load.

### PAGE-046 Fonts pass the token check
The site's fonts MUST be declared in a form that passes the token check's rule on literal values
(TOKENS-027). If they can't be, the design tokens' spec MUST be changed first, in the same pull
request: the change adds new requirements to it, keeping its existing IDs, the owner approves it
before the fonts are declared, and the token check is changed to match. A skip marker is not an
option (TOKENS-057).

### PAGE-047 Elements name their requirements
Every element that implements a requirement in this spec MUST carry `data-req`, listing every
requirement it implements, such as `data-req="PAGE-010 PAGE-011"`, and the requirement traceability
check MUST pass.

## The checks

### PAGE-048 Checks block a merge
The checks MUST run on the built site on every pull request. When any check fails, the pull request
MUST NOT be mergeable, under the same repository rules as the requirement traceability check.

### PAGE-049 One local command, same result
The owner MUST be able to run the checks locally with one command. Over the same files, it MUST give
the same result as the pull-request run.

### PAGE-050 Accessibility check
The accessibility check MUST find no automated WCAG 2.2 Level AA violation on `/cv` or the not-found
page, at a phone width and a desktop width. In the design and the checks, a phone width is 375 px
and a desktop width 1440 px. This check MUST also run at 320 px.

### PAGE-051 Lighthouse check
The Lighthouse check MUST find a score of 90 or more in every Lighthouse category, on both the
mobile and the desktop profile, for every page that loads with a success status, which today is
`/cv` and the site root. The not-found page, which answers with a not-found status, is not scored by
Lighthouse.

### PAGE-052 No-JavaScript check
The no-JavaScript check MUST load `/cv` with scripting turned off, at 320 px and at 1440 px wide,
and confirm that every shown field the CV document holds is present, in order. It MUST read the
expected fields from the CV document, not from a hand-written list.

### PAGE-053 Offline check
The offline check MUST visit `/cv` once online, then turn the network off, open `/cv`, the site root
and an unknown path, and confirm that each shows its full content and styles, with text drawn in the
design's fonts.

### PAGE-054 Keyboard check
The keyboard check MUST move through `/cv` and the not-found page with the keyboard alone, and
confirm that every link is reached, in reading order, with a visible focus indicator.

### PAGE-055 Other-site check
The other-site check MUST load `/cv` and the not-found page and confirm that no request goes to any
other site, naming any address requested.

### PAGE-056 Checks cover every page
The accessibility, keyboard and other-site checks MUST cover every page the site serves, including
the not-found page. The Lighthouse check MUST cover every page that loads with a success status
(PAGE-051). A later feature's pages are checked once they exist, with no change to how the checks
are run.

### PAGE-057 Checks need no network
The checks MUST need no network access beyond the machine running them.

### PAGE-058 Failures and scores reported
Every check MUST run even when another fails. Each failure MUST name the check, the page, the width
or profile, and what failed: the rule and element, the category and score, the missing field, the
link, the font or the address requested. Every run MUST end with a summary of every check's result
and every Lighthouse score.

### PAGE-059 Works offline after one visit
After one complete online visit to `/cv` or the site root, opening `/cv` or an unknown path with no
network MUST show the same page as online, with all its content, styles and fonts. SHELL-052 covers
the site root.

## Search engines

### PAGE-060 Structured data, robots and sitemap
When the site data has an origin, `/cv` and the site root MUST each describe the owner as schema.org
`Person` structured data, built from the CV document: the name, the role as the job title, the site
root's address, and the profile links. The email MUST NOT be included, and with no name nothing is
declared. The site MUST serve `/robots.txt`, which lets every crawler in and names the sitemap, and
`/sitemap.xml`, which lists the full address of every page in the route table and nothing else.
